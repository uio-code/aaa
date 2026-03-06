# Modding Workflow

This guide details how to import, configure, and manage custom 3D character and weapon models in the Three.js FPS Simulator.

## Adding a Custom Character Model (Target)

Instead of using basic geometry (boxes/cylinders), you can use custom 3D character models for the targets. The standard format used for modern web games is `.gltf` or `.glb`.

### Step 1: Exporting the Model
1. Prepare your character model in a software like Blender.
2. Ensure the model is centered at the origin (0,0,0) with its feet at `y=0`.
3. Apply all transformations (Scale: 1,1,1).
4. Export as a `.glb` or `.gltf` file. Keep the file size optimized (use compressed textures if possible).

### Step 2: Loading the Model
1. Add the `GLTFLoader` to your project by including it via CDN or NPM:
   ```html
   <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
   ```

2. Load the model globally during initialization:
   ```javascript
   let customTargetModel;
   const loader = new THREE.GLTFLoader();
   loader.load('models/character.glb', function(gltf) {
       customTargetModel = gltf.scene;

       // Setup shadows and materials
       customTargetModel.traverse(function(child) {
           if (child.isMesh) {
               child.castShadow = true;
               child.receiveShadow = true;
           }
       });
   });
   ```

### Step 3: Updating the `TargetSystem`
In the `TargetSystem` class, modify the `spawnWave` function to clone the loaded model instead of creating a `THREE.BoxGeometry`:

```javascript
// Replace this:
// const target = new THREE.Mesh(this.targetGeo, targetMat);

// With this:
let target;
if (customTargetModel) {
    target = customTargetModel.clone();
} else {
    const targetMat = new THREE.MeshStandardMaterial({ color: 0xff3333, roughness: 0.5 });
    target = new THREE.Mesh(this.targetGeo, targetMat);
}
```

### Step 4: Adjusting Bounding Boxes (Collisions)
The current AI pathing and raycasting logic relies on a fixed radius (`_aiRadius`) and height. Ensure your custom character matches these dimensions roughly, or adjust the `_calcAiMax.y` dynamically using `THREE.Box3().setFromObject(target)`.

---

## Configuring Weapon Models

Currently, the weapon (AK-47) is constructed procedurally using `THREE.BoxGeometry` and `THREE.CylinderGeometry`. You can replace this entirely with a custom 3D model.

### Step 1: Loading the Weapon Model
Similar to the character model, export your weapon as a `.glb` and load it.

```javascript
let customWeaponModel;
loader.load('models/weapon.glb', function(gltf) {
    customWeaponModel = gltf.scene;
    // Scale and orient the weapon correctly
    customWeaponModel.scale.set(0.1, 0.1, 0.1);
    customWeaponModel.rotation.y = Math.PI; // Face forward
});
```

### Step 2: Replacing the Procedural Weapon
Modify the `createWeapon()` function to attach the loaded model instead of the procedural parts:

```javascript
function createWeapon() {
    ak47 = new THREE.Group();

    if (customWeaponModel) {
        ak47.add(customWeaponModel);
    } else {
        // ... (fallback procedural weapon code) ...
    }

    // Crucial: Set offsets
    ak47.position.set(0.3, -0.35, -0.6);
    camera.add(ak47);
}
```

### Step 3: Configuring Anchors (Muzzle Flash, Casing Ejection)
The weapon model needs specific points in space for effects. You must update the positional offsets relative to your new model:

1. **Muzzle Flash (`muzzleMesh`, `muzzleLight`)**:
   Locate the tip of the barrel of your model.
   ```javascript
   muzzleMesh.position.set(0, 0.1, -3.4); // Adjust Z for length, Y for height
   ```

2. **Casing Ejection (`_calcGunTipWorld`)**:
   Update the local position where bullet casings fly out:
   ```javascript
   const ejectPortLocal = _calcGunTipWorld.set(0.05, 0.1, -0.2); // Adjust to side of the gun
   ```

3. **Magazine Drop (`_calcMagTip`)**:
   Update where the empty magazine drops from:
   ```javascript
   const _calcMagTip = new THREE.Vector3(0, -0.6, -0.4);
   ```

### Step 4: Customizing Recoil & ADS Parameters
Adjust the constants at the top of the file to match the feel of your new weapon:
* `ADS_SPEED_MULTIPLIER`: Movement speed while aiming.
* `FIRE_RATE`: Milliseconds between shots.
* `MAX_RECOIL_X`: Maximum vertical kick.
* `BASE_DAMAGE`: Damage per bullet.

---

## End-to-End Workflow Summary
1. **Model Preparation**: Model, texturize, and center objects in Blender. Export as `.glb`.
2. **Asset Loading**: Implement `THREE.GLTFLoader` to load assets asynchronously before starting the game.
3. **Instantiation**: Use `model.clone()` to spawn instances of characters or attach the single weapon model to the camera.
4. **Configuration**: Tweak `scale`, `position`, and `rotation` so models look correct in first-person view.
5. **Anchoring Effects**: Re-align muzzle flashes, bullet tracers, and shell ejection ports manually to fit the exact geometry of your new weapon.
6. **Testing**: Run the game and verify collisions, animations (if applicable), and shooting alignment.