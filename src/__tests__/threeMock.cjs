class Color {
  constructor(color = 0xffffff) {
    this.value = color;
    this.r = 1;
    this.g = 1;
    this.b = 1;
  }
  set(color) {
    this.value = color;
    return this;
  }
  copy(other) {
    this.value = other?.value ?? this.value;
    this.r = other?.r ?? this.r;
    this.g = other?.g ?? this.g;
    this.b = other?.b ?? this.b;
    return this;
  }
  lerp(_target, _alpha) {
    return this;
  }
}

class Vector2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }
}

class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
}

class BaseObject3D {
  constructor() {
    this.children = [];
    this.position = new Vector3();
    this.rotation = new Vector3();
  }
  add(child) {
    this.children.push(child);
    return this;
  }
}

class Scene extends BaseObject3D {
  constructor() {
    super();
    this.environment = null;
  }
}

class Group extends BaseObject3D {}

class Mesh extends BaseObject3D {
  constructor(geometry = null, material = null) {
    super();
    this.geometry = geometry;
    this.material = material;
    this.castShadow = false;
    this.receiveShadow = false;
  }
}

class PerspectiveCamera extends BaseObject3D {
  constructor(fov = 45, aspect = 1, near = 0.1, far = 100) {
    super();
    this.fov = fov;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
  }
  updateProjectionMatrix() {}
}

class WebGLRenderer {
  constructor() {
    this.domElement =
      typeof document !== "undefined" ? document.createElement("canvas") : {};
    this.shadowMap = { enabled: false, type: 0 };
    this.outputColorSpace = "";
    this.toneMapping = 0;
    this.toneMappingExposure = 1;
  }
  setSize() {}
  setPixelRatio() {}
  compile() {}
  render() {}
  getContext() {
    return {};
  }
  dispose() {}
}

class BaseGeometry {
  dispose() {}
}

class IcosahedronGeometry extends BaseGeometry {}
class OctahedronGeometry extends BaseGeometry {}
class TorusGeometry extends BaseGeometry {}
class PlaneGeometry extends BaseGeometry {}

class BaseMaterial {
  constructor(params = {}) {
    this.color = params.color instanceof Color ? params.color : new Color(params.color);
    this.emissive =
      params.emissive instanceof Color ? params.emissive : new Color(params.emissive);
    this.metalness = params.metalness ?? 0;
    this.roughness = params.roughness ?? 1;
    this.wireframe = Boolean(params.wireframe);
  }
  dispose() {}
}

class MeshStandardMaterial extends BaseMaterial {}
class MeshPhysicalMaterial extends BaseMaterial {}
class MeshBasicMaterial extends BaseMaterial {}

class BaseLight extends BaseObject3D {
  constructor(color = 0xffffff, intensity = 1) {
    super();
    this.color = new Color(color);
    this.intensity = intensity;
    this.castShadow = false;
    this.shadow = {
      mapSize: new Vector2(512, 512),
      bias: 0,
      normalBias: 0,
    };
  }
}

class AmbientLight extends BaseLight {}
class DirectionalLight extends BaseLight {}
class PointLight extends BaseLight {}
class HemisphereLight extends BaseLight {}

class CanvasTexture {
  constructor(canvas = null) {
    this.image = canvas;
    this.colorSpace = "";
  }
  dispose() {}
}

class PMREMGenerator {
  constructor() {}
  fromScene() {
    return {
      texture: {},
      dispose() {},
    };
  }
  dispose() {}
}

class OrbitControls {
  constructor(_camera, _domElement) {
    this.enableDamping = false;
    this.dampingFactor = 0.05;
    this.enablePan = true;
    this.minDistance = 0;
    this.maxDistance = Infinity;
  }
  update() {}
  dispose() {}
}

class RoomEnvironment extends Scene {}

const MathUtils = {
  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  },
  damp(x, y, lambda, dt) {
    return x + (y - x) * (1 - Math.exp(-lambda * dt));
  },
};

module.exports = {
  Color,
  Vector2,
  Vector3,
  Scene,
  Group,
  Mesh,
  PerspectiveCamera,
  WebGLRenderer,
  IcosahedronGeometry,
  OctahedronGeometry,
  TorusGeometry,
  PlaneGeometry,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  MeshBasicMaterial,
  AmbientLight,
  DirectionalLight,
  PointLight,
  HemisphereLight,
  CanvasTexture,
  PMREMGenerator,
  OrbitControls,
  RoomEnvironment,
  MathUtils,
  SRGBColorSpace: "srgb",
  ACESFilmicToneMapping: 4,
  PCFSoftShadowMap: 2,
};
