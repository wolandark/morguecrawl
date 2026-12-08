// Serve one socket-activated SSH connection. Lobby users have no host login.
package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"syscall"
	"time"

	"github.com/creack/pty"
	"golang.org/x/crypto/ssh"
)

var accountName = regexp.MustCompile("^[a-zA-Z0-9]{1,20}$")
var termName = regexp.MustCompile("^[a-zA-Z0-9][a-zA-Z0-9.+_-]{0,39}$")

func authenticate(conn ssh.ConnMetadata, password []byte) (*ssh.Permissions, error) {
	if accountName.MatchString(conn.User()) && len(password) > 0 && len(password) <= 4096 {
		ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
		defer cancel()
		auth := exec.CommandContext(ctx, "/usr/bin/sudo", "-n", "/usr/local/libexec/morgue-auth")
		data, err := json.Marshal([]string{conn.User(), string(password)})
		if err == nil {
			auth.Stdin = bytes.NewReader(data)
			out, err := auth.Output()
			name := strings.TrimSpace(string(out))
			if err == nil && accountName.MatchString(name) && strings.EqualFold(name, conn.User()) {
				id := fmt.Sprintf("account-%x", sha256.Sum256([]byte(strings.ToLower(name))))
				return &ssh.Permissions{Extensions: map[string]string{"player": id}}, nil
			}
		}
	}
	time.Sleep(time.Second)
	return nil, fmt.Errorf("lobby login failed")
}

type window struct{ Cols, Rows, XPixels, YPixels uint32 }

func (w window) size() *pty.Winsize {
	return &pty.Winsize{Cols: uint16(min(max(w.Cols, 1), 512)), Rows: uint16(min(max(w.Rows, 1), 256))}
}

func game(ch ssh.Channel, requests <-chan *ssh.Request, id string, conn net.Conn) {
	defer ch.Close()
	var term string
	var size *pty.Winsize
	for req := range requests {
		switch req.Type {
		case "pty-req":
			var p struct {
				Term                         string
				Cols, Rows, XPixels, YPixels uint32
				Modes                        string
			}
			if term == "" && ssh.Unmarshal(req.Payload, &p) == nil {
				term = p.Term
				if !termName.MatchString(term) {
					term = "xterm"
				}
				size = (window{Cols: p.Cols, Rows: p.Rows}).size()
				req.Reply(true, nil)
				continue
			}
		case "shell":
			if size == nil || len(req.Payload) != 0 {
				break
			}
			cmd := exec.Command("/usr/bin/sudo", "-n", "/usr/local/libexec/morgue-session", id)
			cmd.Env = append(os.Environ(), "TERM="+term)
			master, err := pty.StartWithSize(cmd, size)
			if err != nil {
				req.Reply(false, nil)
				return
			}
			conn.SetDeadline(time.Time{})
			req.Reply(true, nil)
			go func() {
				for r := range requests {
					var w window
					ok := r.Type == "window-change" && ssh.Unmarshal(r.Payload, &w) == nil
					if ok {
						pty.Setsize(master, w.size())
					}
					r.Reply(ok, nil)
				}
			}()
			go func() {
				io.Copy(master, ch)
				cmd.Process.Signal(syscall.SIGHUP)
			}()
			io.Copy(ch, master)
			master.Close()
			if err := cmd.Wait(); err != nil {
				ch.SendRequest("exit-status", false, ssh.Marshal(struct{ Code uint32 }{1}))
			} else {
				ch.SendRequest("exit-status", false, ssh.Marshal(struct{ Code uint32 }{0}))
			}
			return
		}
		req.Reply(false, nil)
	}
}

func main() {
	key, err := os.ReadFile(filepath.Join(os.Getenv("CREDENTIALS_DIRECTORY"), "host-key"))
	if err != nil {
		log.Fatal(err)
	}
	signer, err := ssh.ParsePrivateKey(key)
	if err != nil {
		log.Fatal(err)
	}
	cfg := &ssh.ServerConfig{PasswordCallback: authenticate, MaxAuthTries: 3}
	cfg.AddHostKey(signer)
	conn, err := net.FileConn(os.Stdin)
	if err != nil {
		log.Fatal(err)
	}
	defer conn.Close()
	conn.SetDeadline(time.Now().Add(45 * time.Second))
	client, channels, global, err := ssh.NewServerConn(conn, cfg)
	if err != nil {
		return
	}
	defer client.Close()
	go ssh.DiscardRequests(global)
	for incoming := range channels {
		if incoming.ChannelType() != "session" {
			incoming.Reject(ssh.UnknownChannelType, "Interactive game only")
			continue
		}
		ch, requests, err := incoming.Accept()
		if err != nil {
			return
		}
		go func() {
			for extra := range channels {
				extra.Reject(ssh.ResourceShortage, "One game per connection")
			}
		}()
		game(ch, requests, client.Permissions.Extensions["player"], conn)
		return
	}
}
