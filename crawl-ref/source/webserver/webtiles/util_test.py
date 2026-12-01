import pytest

from webtiles import util


class Test_validate_email_address:
    @pytest.mark.parametrize("email, valid", [
        ("user@gmail.com", True),
        ("user.name@gmail.domain.com", True),
        ("", True),  # !!!
        ("user name@gmail.com", False),
        ("user", False),
        ("user@domain", False),
        ("u" * 80 + "@gmail.com", False),
    ])
    def test_validate_email_address(self, email, valid):
        result = util.validate_email_address(email)
        if valid:
            assert result is None
        else:
            assert result is not None


class Test_humanise_bytes:
    @pytest.mark.parametrize("num, expected", [
        (1, "1 bytes"),
        (1000, "1000 bytes"),
        (1000000, "1000.0 kilobytes"),
        (1000000000, "1000.0 megabytes"),
        (1000000000000, "1000.0 gigabytes"),
    ])
    def test_humanise_bytes(self, num, expected):
        assert util.humanise_bytes(num) == expected


def test_player_morgues(tmp_path):
    own = "morgue-Ada-20261129-121314.cs"
    for name in (own, "Ada.txt", "morgue-Bob-20261129-121314.cs", "Ada.cs"):
        (tmp_path / name).touch()
    (tmp_path / own.replace(".cs", ".txt")).symlink_to(tmp_path / "Ada.txt")
    assert util.player_morgues(tmp_path, "Ada") == {
        own: str(tmp_path / own), "Ada.txt": str(tmp_path / "Ada.txt")}


def test_character_slots(tmp_path):
    root = tmp_path / "Ada"
    original = tmp_path / "Ada.cs"
    original.write_bytes(b"existing save")
    first = util.new_character_slot(root)
    second = util.new_character_slot(root)
    assert first != second
    (first / "Ada.cs").touch()
    (second / "Bob.cs").touch()
    (root / "3").symlink_to(first, target_is_directory=True)
    assert util.character_slots(root, "Ada") == {1: first}
    empty = util.new_character_slot(root)
    assert util.character_slots(root, "Ada", resume_slot=4) == {1: first, 4: empty}
    for unavailable in (2, 3, 5):
        assert util.character_slots(root, "Ada", resume_slot=unavailable) == {1: first}
    assert original.read_bytes() == b"existing save"
