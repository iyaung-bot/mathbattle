#!/bin/sh
# 사용: sh run.sh [이름 …]   (필요: numpy scipy scikit-image fast-simplification trimesh embreex pillow / playwright)
cd "$(dirname "$0")" && python3 bake.py "$@" && node faces.cjs && python3 -c "
from PIL import Image
Image.open('../../assets/.bake/faces.png').save('../../assets/faces.webp',quality=86,method=6)"
