import * as THREE from 'three';
import { content } from './content.js';

// --- Configuration ---
const CONFIG = {
    colors: {
        background: 0x87CEEB, // Sky blue
        ground: 0x3b7d3b,     // Grass green
        producer: 0x2ecc71,   // Bright green
        consumer: 0xe74c3c,   // Red
        decomposer: 0xf1c40f, // Yellow
        sun: 0xf39c12         // Orange/Sun
    }
};

// --- State ---
let state = {
    activeSection: 'intro'
};

// --- Scene Setup ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colors.background);
scene.fog = new THREE.Fog(CONFIG.colors.background, 10, 50);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 10);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 1);
sunLight.position.set(10, 20, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
scene.add(sunLight);

// --- Objects Grouping ---
const ecosystemGroup = new THREE.Group();
scene.add(ecosystemGroup);

// 1. Ground
const groundGeo = new THREE.CylinderGeometry(15, 15, 1, 32);
const groundMat = new THREE.MeshStandardMaterial({ color: CONFIG.colors.ground });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.position.y = -0.5;
ground.receiveShadow = true;
ecosystemGroup.add(ground);

// 2. Producers (Trees)
const producersGroup = new THREE.Group();
producersGroup.name = 'producers';
function createTree(x, z) {
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.2, 1, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8B4513 });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.5;
    trunk.castShadow = true;

    const leavesGeo = new THREE.ConeGeometry(1, 2, 8);
    const leavesMat = new THREE.MeshStandardMaterial({ color: CONFIG.colors.producer });
    const leaves = new THREE.Mesh(leavesGeo, leavesMat);
    leaves.position.y = 2;
    leaves.castShadow = true;

    const tree = new THREE.Group();
    tree.add(trunk);
    tree.add(leaves);
    tree.position.set(x, 0, z);
    return tree;
}
producersGroup.add(createTree(-3, -2));
producersGroup.add(createTree(-4, 1));
producersGroup.add(createTree(-2, 3));
ecosystemGroup.add(producersGroup);

// 3. Consumers (Rabbit/Fox placeholder)
const consumersGroup = new THREE.Group();
consumersGroup.name = 'consumers';
function createAnimal(x, z, color, scale = 1) {
    const bodyGeo = new THREE.BoxGeometry(1, 0.6, 1.5);
    const bodyMat = new THREE.MeshStandardMaterial({ color: color });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.3 * scale;
    body.castShadow = true;

    const headGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.set(0, 0.8 * scale, 0.6 * scale);
    head.castShadow = true;

    const animal = new THREE.Group();
    animal.add(body);
    animal.add(head);
    animal.position.set(x, 0, z);
    animal.scale.set(scale, scale, scale);
    return animal;
}
consumersGroup.add(createAnimal(2, 1, CONFIG.colors.consumer, 0.8)); // Rabbit
consumersGroup.add(createAnimal(3, -2, 0x8e44ad, 1.2)); // Fox
ecosystemGroup.add(consumersGroup);

// 4. Decomposers (Mushrooms)
const decomposersGroup = new THREE.Group();
decomposersGroup.name = 'decomposers';
function createMushroom(x, z) {
    const stemGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.4, 8);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.2;

    const capGeo = new THREE.SphereGeometry(0.3, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const capMat = new THREE.MeshStandardMaterial({ color: CONFIG.colors.decomposer });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = 0.4;

    const mushroom = new THREE.Group();
    mushroom.add(stem);
    mushroom.add(cap);
    mushroom.position.set(x, 0, z);
    return mushroom;
}
decomposersGroup.add(createMushroom(0, 4));
decomposersGroup.add(createMushroom(0.5, 4.2));
decomposersGroup.add(createMushroom(-0.5, 3.8));
ecosystemGroup.add(decomposersGroup);

// 5. Sun (Visual only)
const sunGeo = new THREE.SphereGeometry(2, 32, 32);
const sunMat = new THREE.MeshBasicMaterial({ color: CONFIG.colors.sun });
const sun = new THREE.Mesh(sunGeo, sunMat);
sun.position.copy(sunLight.position);
scene.add(sun);


// --- Interaction Logic ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function onMouseClick(event) {
    // Calculate mouse position in normalized device coordinates
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    // Check intersections
    const intersects = raycaster.intersectObjects(ecosystemGroup.children, true);

    if (intersects.length > 0) {
        // Find the parent group name (producers, consumers, decomposers)
        let object = intersects[0].object;
        let targetName = null;

        // Traverse up to find the group with a name
        while (object.parent && object.parent !== ecosystemGroup) {
            if (object.parent.name) {
                targetName = object.parent.name;
                break;
            }
            object = object.parent;
        }

        if (targetName) {
            updateSection(targetName);
        }
    }
}

window.addEventListener('click', onMouseClick);

// --- UI Logic ---
const infoPanel = document.getElementById('info-panel');
const infoTitle = document.getElementById('info-title');
const infoText = document.getElementById('info-text');
const closeBtn = document.getElementById('close-btn');
const navBtns = document.querySelectorAll('.nav-btn');

function updateSection(sectionName) {
    state.activeSection = sectionName;

    // Update UI
    const data = content[sectionName];
    if (data) {
        infoTitle.textContent = data.title;
        infoText.textContent = data.text;
        infoPanel.classList.remove('hidden');
    }

    // Update Buttons
    navBtns.forEach(btn => {
        if (btn.dataset.target === sectionName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Camera Movement (Simple lerp target)
    moveCameraToSection(sectionName);
}

closeBtn.addEventListener('click', () => {
    infoPanel.classList.add('hidden');
    state.activeSection = 'intro';
    moveCameraToSection('intro');
    navBtns.forEach(btn => btn.classList.remove('active'));
});

navBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent 3D click
        updateSection(btn.dataset.target);
    });
});

// --- Camera Animation ---
let targetCameraPos = new THREE.Vector3(0, 5, 10);
let targetLookAt = new THREE.Vector3(0, 0, 0);

function moveCameraToSection(section) {
    switch (section) {
        case 'producers':
            targetCameraPos.set(-6, 3, 6);
            targetLookAt.set(-3, 1, 0);
            break;
        case 'consumers':
            targetCameraPos.set(6, 3, 6);
            targetLookAt.set(3, 1, 0);
            break;
        case 'decomposers':
            targetCameraPos.set(0, 2, 7);
            targetLookAt.set(0, 0.5, 4);
            break;
        case 'cycle':
            targetCameraPos.set(0, 15, 0);
            targetLookAt.set(0, 0, 0);
            break;
        case 'intro':
        default:
            targetCameraPos.set(0, 5, 10);
            targetLookAt.set(0, 0, 0);
            break;
    }
}

// --- Animation Loop ---
let currentLookAt = new THREE.Vector3(0, 0, 0);

function animate() {
    requestAnimationFrame(animate);

    // Smooth camera movement
    camera.position.lerp(targetCameraPos, 0.05);

    // Smooth lookAt
    currentLookAt.lerp(targetLookAt, 0.05);
    camera.lookAt(currentLookAt);

    // Rotate the whole ecosystem slowly for the 'cycle' view or just general ambience
    if (state.activeSection === 'intro') {
        ecosystemGroup.rotation.y += 0.001;
    }

    renderer.render(scene, camera);
}

// Handle Resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Start
animate();
