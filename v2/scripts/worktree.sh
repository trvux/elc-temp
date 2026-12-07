#!/usr/bin/env bash
# Tạo worktree mới từ origin/main để làm một issue, cài phụ thuộc THẬT (không symlink node_modules: Turbopack không chạy được).
# Dùng (từ gốc repo elc-temp): v2/scripts/worktree.sh feat/123-ten-ngan [thư-mục]
set -euo pipefail
branch="${1:?cần tên nhánh, ví dụ feat/123-ten-ngan}"
dir="${2:-../elc-temp-${branch//\//-}}"
git fetch -q origin
git worktree add -b "$branch" "$dir" origin/main
cd "$dir/v2" && bun install --frozen-lockfile
echo "Xong: $dir (chạy thử: cd $dir/v2 && bun run dev)"
