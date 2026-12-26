"""核对发布包与当前工作区，再用独立浏览器离线测试两个入口。"""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile


def main():
    root = Path(__file__).resolve().parents[1]
    manifest = subprocess.check_output(["git", "-c", f"safe.directory={root.as_posix()}", "ls-files", "-z"], cwd=root)
    names = set(manifest.decode("utf-8").strip("\0").split("\0"))
    with tempfile.TemporaryDirectory(prefix="zhiwei-release-") as tmp:
        dest = Path(tmp).resolve()
        with zipfile.ZipFile(root / "知微AI-完整项目.zip") as archive:
            files = [item.filename for item in archive.infolist() if not item.is_dir()]
            if set(files) != names or len(files) != len(names):
                raise ValueError(f"交付清单不一致或存在重复项：{set(files) ^ names}")
            for name in files:
                target = (dest / name).resolve()
                if not target.is_relative_to(dest):
                    raise ValueError(name)
                data = archive.read(name)
                if data.replace(b"\r\n", b"\n") != (root / name).read_bytes().replace(b"\r\n", b"\n"):
                    raise ValueError(f"文件与当前版本不一致：{name}")
                target.parent.mkdir(exist_ok=True, parents=True)
                target.write_bytes(data)
        print(f"已核对 {len(files)} 个文件，开始离线测试", flush=True)
        subprocess.run(["node", "verify-navigation.cjs", "--release", str(dest)],
                       cwd=root / "知微AI", check=True, env={**os.environ, "PYTHON": sys.executable})


if __name__ == "__main__":
    main()
