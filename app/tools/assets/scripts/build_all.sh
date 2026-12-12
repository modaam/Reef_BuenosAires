#!/usr/bin/env bash
# Rebuild every Reef robot asset from the pinned upstream sources.
#   app/public/models/{ur10e,irb6700}/*.glb + LICENSE.txt
#   app/public/mujoco/{ur10e,irb6700}.xml
#   app/src/sim/robots/{ur10e,irb6700}.geometry.json
# then verify (check.py, check_wasm.mjs) and render the proof images (renders/).
# Usage: bash app/tools/assets/scripts/build_all.sh [--no-render]
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"          # app/tools/assets
cd "$HERE"

# ---------------------------------------------------------------- 1. upstream sources at pinned commits
fetch() {  # name url sha path...
  local name=$1 url=$2 sha=$3; shift 3
  local dir="sources/$name"
  if [ ! -d "$dir/.git" ]; then
    mkdir -p "$dir"
    git -C "$dir" init -q
    git -C "$dir" remote add origin "$url"
    git -C "$dir" sparse-checkout set "$@"
  fi
  if [ "$(git -C "$dir" rev-parse HEAD 2>/dev/null || true)" != "$sha" ]; then
    git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$sha"
    git -C "$dir" checkout -q "$sha"
  fi
  echo "source $name @ $(git -C "$dir" rev-parse --short HEAD)"
}
fetch menagerie      https://github.com/google-deepmind/mujoco_menagerie.git             526cc497b73413ecd990200b926be9357c6e6b26 universal_robots_ur10e
fetch ur_description https://github.com/UniversalRobots/Universal_Robots_ROS2_Description.git d2d53bb3dd80ff343852c01464474fd2aee18453 config/ur10e meshes/ur10e urdf
fetch abb            https://github.com/ros-industrial/abb.git                           45f4769d826cf3ac62a65495f2db67b78b0c81df abb_irb6700_support abb_resources

# ---------------------------------------------------------------- 2. environments (tools folder only)
if [ ! -x .venv/bin/python ]; then uv venv --python 3.13 .venv; fi
uv pip install -q --python .venv/bin/python -r requirements.txt
if [ ! -d node_modules ]; then npm ci --no-fund --no-audit; fi
PY=".venv/bin/python -I"

# ---------------------------------------------------------------- 3. build (GLB in link frames, MJCF, geometry JSON)
$PY scripts/build_ur10e.py
$PY scripts/build_irb6700.py
# meshopt + quantisation; no simplification needed (UR 1.07 MB, ABB 0.5 MB)
node scripts/compress.mjs ur10e --level medium
node scripts/compress.mjs irb6700 --level medium
$PY scripts/write_licenses.py

# ---------------------------------------------------------------- 4. verify
$PY scripts/check.py
node scripts/check_wasm.mjs

# ---------------------------------------------------------------- 5. proof renders (headless Chrome)
if [ "${1:-}" != "--no-render" ]; then
  node scripts/render.mjs ur10e irb6700
  node scripts/render.mjs ur10e   --extra "service_front|pose=service&az=35&el=16" \
                                  --extra "housings_overlay|pose=home&overlay=housings&az=35&el=16&zoom=1.3" \
                                  --extra "closeup_wrist|pose=home&az=60&el=12&zoom=5&target=wrist_2"
  node scripts/render.mjs irb6700 --extra "service_front|pose=service&az=35&el=16" \
                                  --extra "housings_overlay|pose=home&overlay=housings&az=35&el=16&zoom=1.2" \
                                  --extra "closeup_wrist|pose=home&az=40&el=20&zoom=5&target=link_5" \
                                  --extra "balancer_q2_-65deg|q=0,-1.134,0,0,0,0&az=270&el=5&zoom=3.2&target=link_1&offset=-0.1,0,-0.1" \
                                  --extra "balancer_q2_+85deg|q=0,1.4835,0,0,0,0&az=270&el=5&zoom=3.2&target=link_1&offset=-0.1,0,-0.1"
fi
echo "done"
