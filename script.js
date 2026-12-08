/**
 * Simulador de Transformação Linear
 * Ciência Maker
 */

const canvas = document.getElementById('sim-canvas');
const ctx = canvas.getContext('2d');
const detValueEl = document.getElementById('det-value');
const detStatusEl = document.getElementById('det-status');
const coordInfoEl = document.getElementById('coord-info');

// Elementos da Matriz
const inputs = {
    m00: document.getElementById('m00'),
    m01: document.getElementById('m01'),
    m10: document.getElementById('m10'),
    m11: document.getElementById('m11')
};

// Configurações
const config = {
    gridSize: 40, // pixels por unidade
    colorGrid: '#e2e8f0',
    colorAxis: '#94a3b8',
    colorI: '#ef4444', // Vermelho para i
    colorJ: '#3b82f6', // Azul para j
    colorShape: 'rgba(37, 99, 235, 0.4)',
    colorShapeStroke: '#1d4ed8',
    colorEigen: 'rgba(168, 85, 247, 0.6)', // Roxo para autovetores
    animationSpeed: 0.1
};

let state = {
    matrix: [1, 0, 0, 1],
    targetMatrix: [1, 0, 0, 1],
    shape: 'f-shape',
    showVectors: true,
    showEigen: true,
    width: 0,
    height: 0,
    mouseX: 0,
    mouseY: 0
};

// Figuras
const shapes = {
    'f-shape': [
        [0, 0], [0, 4], [2, 4], [2, 3.2], [0.8, 3.2], [0.8, 2.4], [1.8, 2.4], [1.8, 1.6], [0.8, 1.6], [0.8, 0]
    ],
    'house': [
        [0, 0], [2, 0], [2, 2], [1, 3], [0, 2], [0, 0], // Contorno
        [0.7, 0], [0.7, 1], [1.3, 1], [1.3, 0] // Porta
    ],
    'star': [
        [0, 2], [0.5, 0.5], [2, 0], [0.5, -0.5], [0, -2], [-0.5, -0.5], [-2, 0], [-0.5, 0.5]
    ],
    'grid': [] // Gerado dinamicamente
};

// Inicializar malha de pontos
for (let x = -5; x <= 5; x++) {
    for (let y = -5; y <= 5; y++) {
        shapes['grid'].push([x, y]);
    }
}

function init() {
    resize();
    window.addEventListener('resize', resize);
    
    // Listeners para os inputs
    Object.keys(inputs).forEach(key => {
        inputs[key].addEventListener('input', updateFromInputs);
    });

    // Listeners para botões de preset
    document.querySelectorAll('.btn-preset').forEach(btn => {
        btn.addEventListener('click', () => {
            const vals = btn.dataset.matrix.split(',').map(Number);
            setMatrix(vals);
        });
    });

    // Seletor de forma
    document.getElementById('shape-select').addEventListener('change', (e) => {
        state.shape = e.target.value;
    });

    // Toggles
    document.getElementById('show-vectors').addEventListener('change', (e) => state.showVectors = e.target.checked);
    document.getElementById('show-eigen').addEventListener('change', (e) => state.showEigen = e.target.checked);

    // Mouse move
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        state.mouseX = (e.clientX - rect.left - state.width / 2) / config.gridSize;
        state.mouseY = -(e.clientY - rect.top - state.height / 2) / config.gridSize;
        coordInfoEl.textContent = `X: ${state.mouseX.toFixed(2)}, Y: ${state.mouseY.toFixed(2)}`;
    });

    requestAnimationFrame(loop);
}

function resize() {
    const parent = canvas.parentElement;
    state.width = parent.clientWidth;
    state.height = parent.clientHeight;
    canvas.width = state.width;
    canvas.height = state.height;
}

function updateFromInputs() {
    state.targetMatrix = [
        parseFloat(inputs.m00.value) || 0,
        parseFloat(inputs.m01.value) || 0,
        parseFloat(inputs.m10.value) || 0,
        parseFloat(inputs.m11.value) || 0
    ];
}

function setMatrix(vals) {
    inputs.m00.value = vals[0];
    inputs.m01.value = vals[1];
    inputs.m10.value = vals[2];
    inputs.m11.value = vals[3];
    state.targetMatrix = [...vals];
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function applyTransform(x, y, m) {
    // x' = ax + by
    // y' = cx + dy
    return {
        x: m[0] * x + m[1] * y,
        y: m[2] * x + m[3] * y
    };
}

function drawGrid() {
    ctx.strokeStyle = config.colorGrid;
    ctx.lineWidth = 1;

    // Linhas verticais
    for (let x = -20; x <= 20; x++) {
        const px = state.width / 2 + x * config.gridSize;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, state.height);
        ctx.stroke();
    }

    // Linhas horizontais
    for (let y = -20; y <= 20; y++) {
        const py = state.height / 2 - y * config.gridSize;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(state.width, py);
        ctx.stroke();
    }

    // Eixos X e Y
    ctx.strokeStyle = config.colorAxis;
    ctx.lineWidth = 2;
    
    // X
    ctx.beginPath();
    ctx.moveTo(0, state.height / 2);
    ctx.lineTo(state.width, state.height / 2);
    ctx.stroke();
    
    // Y
    ctx.beginPath();
    ctx.moveTo(state.width / 2, 0);
    ctx.lineTo(state.width / 2, state.height);
    ctx.stroke();
}

function drawVector(x, y, color, label) {
    const startX = state.width / 2;
    const startY = state.height / 2;
    const endX = startX + x * config.gridSize;
    const endY = startY - y * config.gridSize;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;

    // Linha
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Seta
    const angle = Math.atan2(startY - endY, endX - startX);
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - 15 * Math.cos(angle - Math.PI / 6), endY + 15 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(endX - 15 * Math.cos(angle + Math.PI / 6), endY + 15 * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    // Label
    if (label) {
        ctx.font = 'bold 14px Outfit';
        ctx.fillText(label, endX + 5, endY - 5);
    }
}

function drawShape(m) {
    const points = shapes[state.shape];
    if (points.length === 0) return;

    ctx.fillStyle = config.colorShape;
    ctx.strokeStyle = config.colorShapeStroke;
    ctx.lineWidth = 2;

    if (state.shape === 'grid') {
        points.forEach(p => {
            const t = applyTransform(p[0], p[1], m);
            ctx.beginPath();
            ctx.arc(state.width / 2 + t.x * config.gridSize, state.height / 2 - t.y * config.gridSize, 3, 0, Math.PI * 2);
            ctx.fill();
        });
        return;
    }

    ctx.beginPath();
    points.forEach((p, i) => {
        const t = applyTransform(p[0], p[1], m);
        const px = state.width / 2 + t.x * config.gridSize;
        const py = state.height / 2 - t.y * config.gridSize;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
}

function drawEigenvectors(m) {
    // Matriz [a b; c d] -> m[0] m[1]; m[2] m[3]
    const a = m[0], b = m[1], c = m[2], d = m[3];
    
    // Equação característica: λ² - (a+d)λ + (ad-bc) = 0
    const trace = a + d;
    const det = a * d - b * c;
    
    // Bhaskara: λ = [trace ± sqrt(trace² - 4*det)] / 2
    const delta = trace * trace - 4 * det;
    
    if (delta >= 0) {
        const l1 = (trace + Math.sqrt(delta)) / 2;
        const l2 = (trace - Math.sqrt(delta)) / 2;
        
        const lambdas = [l1];
        if (delta > 0) lambdas.push(l2);
        
        lambdas.forEach(l => {
            // Vetor v tal que (A - λI)v = 0
            // [a-λ  b] [x] = [0]
            // [c  d-λ] [y] = [0]
            let vx, vy;
            if (b !== 0) {
                vx = b;
                vy = l - a;
            } else if (c !== 0) {
                vx = l - d;
                vy = c;
            } else {
                // Diagonal
                if (l === a) { vx = 1; vy = 0; }
                else { vx = 0; vy = 1; }
            }
            
            // Desenhar linha infinita (ou longa)
            const len = 20;
            const norm = Math.sqrt(vx*vx + vy*vy);
            if (norm > 0) {
                vx /= norm;
                vy /= norm;
                ctx.setLineDash([5, 5]);
                ctx.strokeStyle = config.colorEigen;
                ctx.beginPath();
                ctx.moveTo(state.width/2 - vx * len * config.gridSize, state.height/2 + vy * len * config.gridSize);
                ctx.lineTo(state.width/2 + vx * len * config.gridSize, state.height/2 - vy * len * config.gridSize);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        });
    }
}

function loop() {
    // Animação suave
    let changed = false;
    for (let i = 0; i < 4; i++) {
        if (Math.abs(state.matrix[i] - state.targetMatrix[i]) > 0.001) {
            state.matrix[i] = lerp(state.matrix[i], state.targetMatrix[i], config.animationSpeed);
            changed = true;
        } else {
            state.matrix[i] = state.targetMatrix[i];
        }
    }

    // Limpar
    ctx.clearRect(0, 0, state.width, state.height);

    drawGrid();

    if (state.showEigen) {
        drawEigenvectors(state.matrix);
    }

    drawShape(state.matrix);

    if (state.showVectors) {
        // Vetor i original e transformado
        const ti = applyTransform(1, 0, state.matrix);
        drawVector(ti.x, ti.y, config.colorI, "i'");
        
        const tj = applyTransform(0, 1, state.matrix);
        drawVector(tj.x, tj.y, config.colorJ, "j'");
    }

    // Atualizar info do Determinante
    const det = state.matrix[0] * state.matrix[3] - state.matrix[1] * state.matrix[2];
    detValueEl.textContent = det.toFixed(2);
    if (Math.abs(det) < 0.01) {
        detStatusEl.textContent = "(Espaço colapsado!)";
        detStatusEl.className = "det-zero";
    } else {
        detStatusEl.textContent = det > 0 ? "(O espaço é preservado)" : "(Espaço invertido)";
        detStatusEl.className = "det-ok";
    }

    requestAnimationFrame(loop);
}

init();
