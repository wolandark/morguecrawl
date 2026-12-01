from unittest import TestCase
from unittest.mock import Mock, patch

from webtiles.ws_handler import CrawlWebSocket


class TestGameHeartbeat(TestCase):
    def test_transport_pong_during_character_creation(self):
        socket = Mock(spec=CrawlWebSocket)
        socket.received_pong = False
        socket.client_closed = False
        socket.logger = Mock()
        socket.is_in_lobby.return_value = False
        socket.is_running.return_value = True
        socket.process = Mock()
        socket.process.idle_time.return_value = 600

        with patch("webtiles.ws_handler.config.get", return_value=18000):
            CrawlWebSocket.on_pong(socket, b"")
            CrawlWebSocket.check_connection(socket)
            socket.close.assert_not_called()
            socket.process.stop.assert_not_called()
            socket.reset_timeout.assert_called_once_with()

            socket.process.idle_time.return_value = 18001
            CrawlWebSocket.check_connection(socket)
            socket.process.stop.assert_called_once_with()
