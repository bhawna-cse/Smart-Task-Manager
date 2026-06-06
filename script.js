let tasks = JSON.parse(localStorage.getItem('smart_tasks')) || [];
let activePlayingAudio = null;

// --- 1. BACKGROUND AUTO SLIDER TIMER (Sirf 2 Images Ke Liye) ---
let currentSlide = 0;
function changeBackground() {
    const slides = document.querySelectorAll('.slide');
    if (slides.length < 2) return; // Guard logic
    
    slides[currentSlide].classList.remove('active');
    currentSlide = (currentSlide + 1) % slides.length;
    slides[currentSlide].classList.add('active');
}

document.addEventListener('DOMContentLoaded', () => {
    readTasks();
    
    // Auto change background every 4 seconds
    setInterval(changeBackground, 4000);
    
    // Live countdown and alarm checker thread (Every 1 second)
    setInterval(() => {
        updateLiveCountdowns();
        checkDeadlines();
    }, 1000);
});

// 2. CREATE OPERATION
function createTask() {
    const taskInput = document.getElementById('taskInput');
    const limitDays = parseInt(document.getElementById('limitDays').value) || 0;
    const limitHours = parseInt(document.getElementById('limitHours').value) || 0;
    const limitMinutes = parseInt(document.getElementById('limitMinutes').value) || 0;
    const limitSeconds = parseInt(document.getElementById('limitSeconds').value) || 0;

    const taskText = taskInput.value.trim();

    if (taskText === "") {
        alert("Please enter a task name! ❌");
        return;
    }

    const targetDeadline = new Date();
    
    if (limitDays === 0 && limitHours === 0 && limitMinutes === 0 && limitSeconds === 0) {
        targetDeadline.setHours(targetDeadline.getHours() + 24);
    } else {
        targetDeadline.setDate(targetDeadline.getDate() + limitDays);
        targetDeadline.setHours(targetDeadline.getHours() + limitHours);
        targetDeadline.setMinutes(targetDeadline.getMinutes() + limitMinutes);
        targetDeadline.setSeconds(targetDeadline.getSeconds() + limitSeconds);
    }

    const newTask = {
        id: Date.now(),
        title: taskText,
        deadline: targetDeadline.toISOString(),
        alertTriggered: false
    };

    tasks.push(newTask);
    saveAndRefresh();
    
    taskInput.value = "";
    document.getElementById('limitDays').value = 0;
    document.getElementById('limitHours').value = 0;
    document.getElementById('limitMinutes').value = 0;
    document.getElementById('limitSeconds').value = 0;
}

// 3. READ OPERATION
function readTasks() {
    const taskList = document.getElementById('taskList');
    if (!taskList) return;
    taskList.innerHTML = "";

    if (tasks.length === 0) {
        taskList.innerHTML = `<p style="text-align:center; color:#7f8c8d; width:100%; margin-top:15px; font-size:15px;">No tasks for today! Lazy day? ☕</p>`;
        return;
    }

    tasks.forEach(task => {
        const li = document.createElement('li');
        
        const formattedDate = new Date(task.deadline).toLocaleString([], {
            weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
        });

        li.innerHTML = `
            <div class="task-info">
                <span class="task-title">${task.title}</span>
                <span style="font-size: 11px; color: #718096; margin-top: 2px;">📅 Due: ${formattedDate}</span>
                <span class="task-time" id="countdown-${task.id}">Calculating...</span>
            </div>
            <div class="action-btns">
                <button class="edit-btn" onclick="updateTask(${task.id})">Edit</button>
                <button class="delete-btn" onclick="deleteTask(${task.id})">Done</button>
            </div>
        `;
        taskList.appendChild(li);
    });

    updateLiveCountdowns();
}

// 4. COUNTDOWN ENGINE
function updateLiveCountdowns() {
    const now = new Date().getTime();

    tasks.forEach(task => {
        const countdownElement = document.getElementById(`countdown-${task.id}`);
        if (!countdownElement) return;

        const deadlineTime = new Date(task.deadline).getTime();
        const timeDifference = deadlineTime - now;

        if (timeDifference > 0) {
            const days = Math.floor(timeDifference / (1000 * 60 * 60 * 24));
            const hours = Math.floor((timeDifference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((timeDifference % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeDifference % (1000 * 60)) / 1000);

            let timeString = "⏳ Left: ";
            if (days > 0) timeString += `${days}d `;
            timeString += `${hours}h ${minutes}m ${seconds}s`;

            countdownElement.innerText = timeString;
            countdownElement.classList.remove('expired');
        } else {
            countdownElement.innerText = "🚨 Time Overdue!";
            countdownElement.classList.add('expired');
        }
    });
}

// 5. UPDATE OPERATION
function updateTask(id) {
    const task = tasks.find(t => t.id === id);
    const newTitle = prompt("Update task title:", task.title);
    
    if (newTitle !== null && newTitle.trim() !== "") {
        task.title = newTitle.trim();
        const changeTime = confirm("Do you want to reset deadline to next 24 hours?");
        if (changeTime) {
            const defaultDeadline = new Date();
            defaultDeadline.setHours(defaultDeadline.getHours() + 24);
            task.deadline = defaultDeadline.toISOString().slice(0, 16);
            task.alertTriggered = false;
        }
        saveAndRefresh();
    }
}

// 6. DELETE OPERATION
function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveAndRefresh();
    
    const activeAlarmsExist = tasks.some(t => new Date(t.deadline).getTime() < new Date().getTime() && t.alertTriggered);
    if (!activeAlarmsExist && activePlayingAudio) {
        try {
            activePlayingAudio.pause();
            activePlayingAudio.currentTime = 0;
            activePlayingAudio = null;
        } catch(e) { console.log("Audio stop handled."); }
    }
}

// 7. DUAL ALARM LOGIC
function checkDeadlines() {
    const now = new Date().getTime();
    let shouldPlayAlarm = false;
    let expiredTaskName = "";

    tasks.forEach(task => {
        const deadlineTime = new Date(task.deadline).getTime();
        
        if (now > deadlineTime && !task.alertTriggered) {
            task.alertTriggered = true;
            shouldPlayAlarm = true;
            expiredTaskName = task.title;
            localStorage.setItem('smart_tasks', JSON.stringify(tasks));
        }
    });

    if (shouldPlayAlarm) {
        const track1 = document.getElementById('alarmTrack1');
        const track2 = document.getElementById('alarmTrack2');
        
        if (track1 && track2 && !activePlayingAudio) {
            const chooseRandom = Math.random() < 0.5;
            activePlayingAudio = chooseRandom ? track1 : track2;
            
            activePlayingAudio.play().catch(e => {
                console.log("Audio waiting for user click.");
            });
        }
        
        readTasks();
        setTimeout(() => {
            alert(`⏰ Time Overdue Alert!\nUnfinished Task: "${expiredTaskName}"`);
        }, 300);
    }
}

function saveAndRefresh() {
    localStorage.setItem('smart_tasks', JSON.stringify(tasks));
    readTasks();
}