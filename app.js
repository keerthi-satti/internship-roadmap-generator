// app.js
import { auth, db } from './firebase.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
    doc,
    setDoc,
    getDoc,
    updateDoc,
    collection,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { generateRoadmap, generateFallbackRoadmap } from './ai.js';

// --- State Management ---
let currentUser = null;
let currentRoadmapId = null;

// --- DOM Elements ---
const mainContent = document.getElementById('mainContent');
const appLoading = document.getElementById('appLoading');
const onboardingSection = document.getElementById('onboardingSection');
const loadingSection = document.getElementById('generationLoading');
const roadmapSection = document.getElementById('roadmapSection');
const roadmapContent = document.getElementById('roadmapContent');
const taskList = document.getElementById('taskList');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const logoutBtn = document.getElementById('logoutBtn');
const resetBtn = document.getElementById('resetRoadmapBtn');

// --- Initialization ---
const init = () => {
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            currentUser = user;
            // Check if user has an existing roadmap
            await loadUserRoadmap(user.uid);
            appLoading.classList.add('hidden');
            mainContent.classList.remove('hidden');
        } else {
            // Redirect happens in auth.js, but double check
            window.location.href = 'index.html';
        }
    });
};

logoutBtn.addEventListener('click', async () => {
    try {
        await signOut(auth);
        window.location.href = 'index.html';
    } catch (error) {
        console.error("Logout failed", error);
    }
});

// --- Roadmap & Task Logic ---

const loadUserRoadmap = async (uid) => {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists() && userSnap.data().activeRoadmapId) {
        currentRoadmapId = userSnap.data().activeRoadmapId;
        const roadmapRef = doc(db, 'users', uid, 'roadmaps', currentRoadmapId);
        const roadmapSnap = await getDoc(roadmapRef);

        if (roadmapSnap.exists()) {
            renderRoadmapView(roadmapSnap.data().rawAIOutput);
            setupRealtimeTaskListener(uid, currentRoadmapId);
            onboardingSection.classList.add('hidden');
            roadmapSection.classList.remove('hidden');
            return;
        }
    }

    // No roadmap found
    showOnboarding();
};

const showOnboarding = () => {
    onboardingSection.classList.remove('hidden');
    roadmapSection.classList.add('hidden');
};

// --- Form Handling ---
const formSteps = document.querySelectorAll('.form-step');
const stepDots = document.querySelectorAll('.step-dot');
const nextBtns = document.querySelectorAll('.next-step');
const prevBtns = document.querySelectorAll('.prev-step');
const roadmapForm = document.getElementById('roadmapForm');
const softSkillsInput = document.querySelector('input[name="softSkills"]');
const softSkillsValue = document.getElementById('softSkillsValue');

let currentStep = 0;

// Update UI for Steps
const updateFormStep = () => {
    formSteps.forEach((step, index) => {
        if (index === currentStep) {
            step.classList.add('active');
        } else {
            step.classList.remove('active');
        }
    });

    stepDots.forEach((dot, index) => {
        if (index <= currentStep) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });
};

nextBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Validate current step
        const valid = validateStep(currentStep);
        if (valid) {
            currentStep++;
            updateFormStep();
        }
    });
});

prevBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        currentStep--;
        updateFormStep();
    });
});

softSkillsInput.addEventListener('input', (e) => {
    softSkillsValue.textContent = e.target.value;
});

const validateStep = (stepIndex) => {
    const activeStep = formSteps[stepIndex];
    const inputs = activeStep.querySelectorAll('input, select');
    let isValid = true;

    inputs.forEach(input => {
        if (input.hasAttribute('required') && !input.value) {
            isValid = false;
            input.style.borderColor = "#ef4444";
        } else {
            input.style.borderColor = "var(--glass-border)";
        }
    });

    return isValid;
};

// Form Submission & Generation
roadmapForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Collect Data
    const formData = new FormData(roadmapForm);
    const userData = Object.fromEntries(formData.entries());

    // Show Loading
    onboardingSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');

    // Generate Roadmap
    let result = await generateRoadmap(userData);

    if (!result.success) {
        console.warn("API Failed, using fallback. Error:", result.error);
        alert(`Gemini API Failed: ${result.error}\n\nFalling back to offline mode.`);
        const fallbackMarkdown = generateFallbackRoadmap(userData);
        result = { success: true, roadmap: fallbackMarkdown };
    }

    // Process and Save
    await saveRoadmap(result.roadmap);
});

// --- Roadmap Rendering (JSON) ---
const renderRoadmapView = (roadmapData) => {
    // Legacy support for Markdown strings (or errors)
    if (typeof roadmapData === 'string') {
        roadmapContent.innerHTML = marked.parse(roadmapData);
        return;
    }

    // Render JSON Structure
    let html = `
        <div class="mb-4">
            <h2 style="margin-bottom: 0.5rem">Target: ${roadmapData.targetRole || 'Role'} @ ${roadmapData.targetCompany || 'Company'}</h2>
            <p style="font-size: 1.1rem; color: var(--text-secondary)">${roadmapData.overview}</p>
        </div>
        
        <div class="glass-card mb-4">
            <h3 style="margin-bottom: 1rem">Skill Stack</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
                <div>
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">Core Skills</h4>
                    <ul style="padding-left: 1.2rem; line-height: 1.6;">
                        ${roadmapData.skillStack.core.map(s => `<li>${s}</li>`).join('')}
                    </ul>
                </div>
                <div>
                    <h4 style="color: var(--success); margin-bottom: 0.5rem;">Supporting Skills</h4>
                    <ul style="padding-left: 1.2rem; line-height: 1.6;">
                        ${roadmapData.skillStack.supporting.map(s => `<li>${s}</li>`).join('')}
                    </ul>
                </div>
            </div>
        </div>
    `;

    roadmapData.phases.forEach(phase => {
        html += `<h2 class="mt-4" style="font-size: 1.5rem; border-left: 4px solid var(--primary); padding-left: 1rem;">${phase.phaseName}</h2>`;
        phase.weeks.forEach(week => {
            html += `
                <div class="week-container">
                    <div class="week-header">
                        <div class="week-title">${week.week}</div>
                        <div class="week-theme">${week.theme}</div>
                    </div>
                    
                    <div class="tasks-col">
                        <div class="col-title">Action Items</div>
                        ${week.tasks.map(t => `
                            <div style="padding: 0.5rem; background: rgba(0,0,0,0.2); border-radius: 4px; font-size: 0.95rem;">
                                • ${t}
                            </div>
                        `).join('')}
                    </div>
                    
                    <div class="resources-col">
                        <div class="col-title">Resources</div>
                        ${week.resources.map(r => `
                            <a href="${r.url}" target="_blank" class="resource-link">
                                <span class="resource-icon">📚</span>
                                <span>${r.name}</span>
                            </a>
                        `).join('')}
                    </div>
                </div>
            `;
        });
    });

    roadmapContent.innerHTML = html;
};

const saveRoadmap = async (roadmapData) => {
    if (!currentUser) return;

    try {
        const roadmapId = Date.now().toString();
        const userRef = doc(db, 'users', currentUser.uid);
        const roadmapRef = doc(db, 'users', currentUser.uid, 'roadmaps', roadmapId);

        // 1. Parse Tasks from JSON
        const tasks = extractTasksFromJSON(roadmapData);

        // 2. Save Roadmap Metadata
        await setDoc(roadmapRef, {
            rawAIOutput: roadmapData, // Now storing JSON object
            createdAt: new Date(),
            totalTasks: tasks.length,
            completedTasks: 0
        });

        // 3. Save Tasks as Sub-collection
        const tasksRef = collection(db, 'users', currentUser.uid, 'roadmaps', roadmapId, 'tasks');
        const batchPromises = tasks.map(task => {
            const taskDoc = doc(tasksRef, task.id);
            return setDoc(taskDoc, task);
        });
        await Promise.all(batchPromises);

        // 4. Update User Profile
        await setDoc(userRef, {
            activeRoadmapId: roadmapId
        }, { merge: true });

        // 5. Update Local State & Render
        currentRoadmapId = roadmapId;
        loadingSection.classList.add('hidden');
        renderRoadmapView(roadmapData);
        setupRealtimeTaskListener(currentUser.uid, roadmapId);
        roadmapSection.classList.remove('hidden');

    } catch (error) {
        console.error("Error saving roadmap:", error);
        alert(`Failed to save roadmap. Error: ${error.message}\n\nCheck your console for more details.`);
        loadingSection.classList.add('hidden');
        onboardingSection.classList.remove('hidden');
    }
};

const extractTasksFromJSON = (roadmapData) => {
    const tasks = [];

    // Legacy markdown support
    if (typeof roadmapData === 'string') {
        const lines = roadmapData.split('\n');
        lines.forEach(line => {
            if (line.trim().startsWith('- ') && line.length > 5 && !line.includes('http')) {
                tasks.push({
                    id: 'task_' + Math.random().toString(36).substr(2, 9),
                    text: line.trim().substring(2),
                    completed: false,
                    createdAt: new Date()
                });
            }
        });
        return tasks;
    }

    // JSON Parsing
    roadmapData.phases.forEach(phase => {
        phase.weeks.forEach(week => {
            week.tasks.forEach(taskText => {
                tasks.push({
                    id: 'task_' + Math.random().toString(36).substr(2, 9),
                    text: taskText,
                    completed: false,
                    createdAt: new Date(),
                    week: week.week
                });
            });
        });
    });

    return tasks;
};

// --- Task Management Component (Real-time) ---

const setupRealtimeTaskListener = (uid, roadmapId) => {
    const tasksQuery = collection(db, 'users', uid, 'roadmaps', roadmapId, 'tasks');

    // Unsubscribe previous listener if exists? (Simple app, maybe not needed)

    onSnapshot(tasksQuery, (snapshot) => {
        const tasks = [];
        let completedCount = 0;

        snapshot.forEach(doc => {
            const data = doc.data();
            tasks.push(data);
            if (data.completed) completedCount++;
        });

        // Sort tasks? Maybe by creation or just valid list order
        // Firestore doesn't guarantee order unless we index. 
        // For now, client-side sort might be random unless we added an index field.
        // Let's just render.

        renderTasks(tasks);
        updateProgress(completedCount, tasks.length);
    });
};

const renderTasks = (tasks) => {
    taskList.innerHTML = '';

    if (tasks.length === 0) {
        taskList.innerHTML = '<p class="text-center">No tasks found.</p>';
        return;
    }

    tasks.forEach(task => {
        const div = document.createElement('div');
        div.className = 'task-item';
        div.innerHTML = `
            <div class="checkbox-wrapper">
                <input type="checkbox" class="task-checkbox" 
                    id="${task.id}" 
                    ${task.completed ? 'checked' : ''}>
            </div>
            <div class="task-text ${task.completed ? 'completed' : ''}">${task.text}</div>
        `;

        // Add Event Listener
        const checkbox = div.querySelector('input');
        checkbox.addEventListener('change', () => toggleTask(task.id, checkbox.checked));

        taskList.appendChild(div);
    });
};

const toggleTask = async (taskId, isCompleted) => {
    if (!currentUser || !currentRoadmapId) return;

    const taskRef = doc(db, 'users', currentUser.uid, 'roadmaps', currentRoadmapId, 'tasks', taskId);
    try {
        await updateDoc(taskRef, {
            completed: isCompleted
        });
    } catch (e) {
        console.error("Error updating task:", e);
    }
};

const updateProgress = (completed, total) => {
    if (total === 0) return;
    const percentage = Math.round((completed / total) * 100);
    progressBar.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}%`;
};

// Reset Func
resetBtn.addEventListener('click', async () => {
    if (confirm("Are you sure? This will hide your current roadmap and start a new one.")) {
        // We don't delete old data, just reset the view flow
        roadmapSection.classList.add('hidden');
        onboardingSection.classList.remove('hidden');
        currentStep = 0;
        updateFormStep();
    }
});

// Run Init
init();

