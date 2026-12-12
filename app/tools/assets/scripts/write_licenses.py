"""Write public/models/<model>/LICENSE.txt: attribution header + the upstream licence texts, verbatim."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import PUBLIC_MODELS, SOURCES

PINS = {
    "menagerie": "526cc497b73413ecd990200b926be9357c6e6b26",
    "ur_description": "d2d53bb3dd80ff343852c01464474fd2aee18453",
    "abb": "45f4769d826cf3ac62a65495f2db67b78b0c81df",
}

UR_HEADER = f"""Universal Robots UR10e - visual meshes for Reef (public/models/ur10e/*.glb)
==========================================================================

Source of the geometry
  Universal Robots A/S, Universal_Robots_ROS2_Description ("ur_description" 4.4.1)
  https://github.com/UniversalRobots/Universal_Robots_ROS2_Description  (commit {PINS['ur_description']})
  files: meshes/ur10e/visual/{{base,shoulder,upperarm,forearm,wrist1,wrist2,wrist3}}.dae
         placed with config/ur10e/visual_parameters.yaml
  Licence: BSD-3-Clause (package.xml: <license file="LICENSE">BSD-3-Clause</license>; the README restricts only the
  UR8 Long / UR15 / UR18 / UR20 / UR30 / g-Series / Smart Panel meshes to UR's "Graphical Documentation" terms -
  the UR10e meshes are NOT among them).

Cross-check reference (same triangles, used to verify placement; not redistributed)
  google-deepmind/mujoco_menagerie, universal_robots_ur10e (commit {PINS['menagerie']}),
  BSD-3-Clause, "Copyright 2018 ROS Industrial Consortium" - derived from ros-industrial/universal_robot.

Modifications made by Reef (tools/assets/scripts/build_ur10e.py + compress.mjs)
  COLLADA -> glTF 2.0 binary; vertices transformed into each URDF link frame (metres, Z-up, no Y-up conversion);
  per-material primitives renamed (LinkGrey -> ur_tube_aluminium, JointGrey -> ur_joint_housing,
  URBlue -> ur_blue_cap, Black -> ur_black_plastic); vertices welded and normals recomputed (32 deg crease angle);
  KHR_mesh_quantization + EXT_meshopt_compression.  "Universal Robots" and "UR10e" are trademarks of
  Universal Robots A/S; their use here is descriptive only.

The licence texts of both upstream works follow, unmodified.

"""

ABB_HEADER = f"""ABB IRB 6700-235/2.65 - visual meshes for Reef (public/models/irb6700/*.glb)
===========================================================================

Source of the geometry
  ROS-Industrial, ros-industrial/abb, packages abb_irb6700_support 1.5.0 (authors Michael Ripperger,
  Levi Armstrong (SwRI); maintained by the ROS-Industrial community, not by ABB) and abb_resources 1.5.0
  https://github.com/ros-industrial/abb  (branch noetic-devel, commit {PINS['abb']})
  files: meshes/irb6700/visual/{{base_link,link_1,link_5,link_6,cylinder,piston}}.stl
         meshes/irb6700_235_265/visual/{{link_2,link_3,link_4}}.stl  (the 235 kg / 2.65 m variant)
  colours: abb_resources/urdf/common_colours.xacro (RAL 7035 graphite white)
  Licence: Apache License 2.0 (full text below).  No NOTICE file is present in the source packages.

Modifications made by Reef (tools/assets/scripts/build_irb6700.py + compress.mjs) - Apache-2.0 section 4(b)
  STL -> glTF 2.0 binary; cylinder.stl / piston.stl renamed balancer_cylinder / balancer_piston; the piston mesh
  is re-originated at its rod-eye pin centre; stray slivers removed (98-face shell in base_link, 2-face sliver in
  link_4); vertices welded, normals computed with a 40 deg crease angle; materials assigned
  (abb_graphite_white, abb_flange_steel on link_6, abb_balancer_rod on the piston);
  KHR_mesh_quantization + EXT_meshopt_compression.  "ABB" and "IRB" are trademarks of ABB; their use here is
  descriptive only.  The geometry is a community model, not ABB CAD.

The licence text follows, unmodified.

"""


def main():
    ur = PUBLIC_MODELS / "ur10e" / "LICENSE.txt"
    ur.parent.mkdir(parents=True, exist_ok=True)
    ur.write_text(UR_HEADER
                  + "-" * 78 + "\nUniversal_Robots_ROS2_Description - LICENSE (BSD-3-Clause)\n" + "-" * 78 + "\n"
                  + (SOURCES / "ur_description" / "LICENSE").read_text()
                  + "\n" + "-" * 78 + "\nmujoco_menagerie/universal_robots_ur10e - LICENSE (BSD-3-Clause)\n" + "-" * 78 + "\n"
                  + (SOURCES / "menagerie" / "universal_robots_ur10e" / "LICENSE").read_text())
    abb = PUBLIC_MODELS / "irb6700" / "LICENSE.txt"
    abb.parent.mkdir(parents=True, exist_ok=True)
    abb.write_text(ABB_HEADER + "-" * 78 + "\nabb_irb6700_support - LICENSE (Apache-2.0)\n" + "-" * 78 + "\n"
                   + (SOURCES / "abb" / "abb_irb6700_support" / "LICENSE").read_text())
    print("wrote", ur, "and", abb)


if __name__ == "__main__":
    main()
