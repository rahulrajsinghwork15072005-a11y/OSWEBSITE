// script.js — ULTIMATE OS VISUALIZER — ENHANCED EDITION — NO STRETCH FIX

// ========================= PROCESS COLORS =========================
const PROC_COLORS = [
    '#f97316','#3b82f6','#22c55e','#a855f7','#ef4444',
    '#06b6d4','#eab308','#ec4899','#14b8a6','#f59e0b',
    '#8b5cf6','#10b981','#f43f5e','#6366f1','#84cc16'
];

// ========================= GLOBAL STATE =========================
let processes = [
    { pid: "P1", arrival: 0, burst: 5, priority: 2, deadline: 10, color: PROC_COLORS[0] },
    { pid: "P2", arrival: 1, burst: 3, priority: 1, deadline: 8,  color: PROC_COLORS[1] },
    { pid: "P3", arrival: 2, burst: 8, priority: 3, deadline: 15, color: PROC_COLORS[2] },
    { pid: "P4", arrival: 3, burst: 6, priority: 4, deadline: 12, color: PROC_COLORS[3] }
];

let currentTimeline = [], currentScheduleProcs = [], currentReadyQueueSnapshots = [];
let animationInterval = null, currentAnimIndex = 0, isPlaying = false, animationSpeed = 400;
let ganttCanvas, timelineSlider, playPauseBtn;
let wtChartInst = null, tatChartInst = null, utilChartInst = null;
let compWTChart = null, compTATChart = null, compTPChart = null;
let diskCompareChartInst = null, pageCompareChartInst = null;

// ========================= CLOCK =========================
function updateClock() {
    const d = new Date();
    document.getElementById('clockDisplay').textContent =
        [d.getHours(), d.getMinutes(), d.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':');
}
setInterval(updateClock, 1000); updateClock();

// ========================= TAB NAVIGATION =========================
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const tab = document.getElementById('tab-' + btn.dataset.tab);
        if (tab) tab.classList.add('active');
    });
});
document.querySelectorAll('.mem-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.mem-tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.mem-tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const tab = document.getElementById('mtab-' + btn.dataset.mtab);
        if (tab) tab.classList.add('active');
    });
});
document.querySelectorAll('.ipc-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.ipc-tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.ipc-tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        const tab = document.getElementById('itab-' + btn.dataset.itab);
        if (tab) tab.classList.add('active');
    });
});

// ========================= PROCESS TABLE =========================
function renderProcessTable() {
    const tbody = document.getElementById("processTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";
    processes.forEach((p, idx) => {
        const row = tbody.insertRow();
        row.insertCell(0).innerHTML = `<strong>${p.pid}</strong>`;
        row.insertCell(1).innerHTML = `<input type="number" class="arrival-input" data-idx="${idx}" value="${p.arrival}" step="1" min="0">`;
        row.insertCell(2).innerHTML = `<input type="number" class="burst-input" data-idx="${idx}" value="${p.burst}" min="1">`;
        row.insertCell(3).innerHTML = `<input type="number" class="priority-input" data-idx="${idx}" value="${p.priority}" min="0">`;
        row.insertCell(4).innerHTML = `<input type="number" class="deadline-input" data-idx="${idx}" value="${p.deadline}" min="1">`;
        row.insertCell(5).innerHTML = `<input type="color" class="color-input" data-idx="${idx}" value="${p.color}">`;
        row.insertCell(6).innerHTML = `<button class="xp-button danger remove-process" data-idx="${idx}" style="padding:3px 10px;font-size:0.7rem;">✕</button>`;
    });
    document.querySelectorAll('.arrival-input').forEach(inp => inp.addEventListener('change', e => { processes[+e.target.dataset.idx].arrival = parseFloat(e.target.value)||0; }));
    document.querySelectorAll('.burst-input').forEach(inp => inp.addEventListener('change', e => { processes[+e.target.dataset.idx].burst = parseInt(e.target.value)||1; }));
    document.querySelectorAll('.priority-input').forEach(inp => inp.addEventListener('change', e => { processes[+e.target.dataset.idx].priority = parseInt(e.target.value)||0; }));
    document.querySelectorAll('.deadline-input').forEach(inp => inp.addEventListener('change', e => { processes[+e.target.dataset.idx].deadline = parseInt(e.target.value)||1; }));
    document.querySelectorAll('.color-input').forEach(inp => inp.addEventListener('change', e => { processes[+e.target.dataset.idx].color = e.target.value; }));
    document.querySelectorAll('.remove-process').forEach(btn => btn.addEventListener('click', () => { processes.splice(+btn.dataset.idx, 1); renderProcessTable(); }));
}

// ========================= SCHEDULING ALGORITHMS =========================
function computeSchedulingBasic(procList, algo, quantum = 3) {
    let procs = procList.map(p => ({ ...p, remaining: p.burst, startTime: -1, finishTime: 0, finished: false }));
    let timeline = [], time = 0, n = procs.length;

    if (algo === "fcfs") {
        let sorted = [...procs].sort((a,b) => a.arrival - b.arrival);
        for (let p of sorted) { time = Math.max(time, p.arrival); let s=time; time+=p.burst; timeline.push({pid:p.pid,start:s,end:time,color:p.color}); p.startTime=s; p.finishTime=time; }
    } else if (algo === "sjf_np") {
        let ct=0; while(ct<n) { let avail=procs.filter(p=>p.arrival<=time && !p.finished); if(!avail.length){time=Math.min(...procs.filter(p=>!p.finished).map(p=>p.arrival));continue;} avail.sort((a,b)=>a.burst-b.burst); let sel=avail[0]; let s=time; time+=sel.burst; timeline.push({pid:sel.pid,start:s,end:time,color:sel.color}); sel.startTime=s;sel.finishTime=time;sel.finished=true;ct++; }
    } else if (algo === "srtf") {
        let last=null, segStart=0; while(procs.some(p=>p.remaining>0)) { let arrived=procs.filter(p=>p.arrival<=time && p.remaining>0); if(!arrived.length){time=Math.min(...procs.filter(p=>p.remaining>0).map(p=>p.arrival));continue;} arrived.sort((a,b)=>a.remaining-b.remaining); let next=arrived[0]; if(last!==next.pid && last!==null) { let lp=procs.find(p=>p.pid===last); timeline.push({pid:last,start:segStart,end:time,color:lp?.color}); } if(next.startTime===-1) next.startTime=time; let nxtArr=Math.min(...procs.filter(p=>p.remaining>0&&p.arrival>time).map(p=>p.arrival).concat([Infinity])); let exec=Math.min(next.remaining,nxtArr-time); if(exec<=0){time=nxtArr;continue;} last=next.pid;segStart=time;time+=exec;next.remaining-=exec; if(next.remaining===0){next.finishTime=time;timeline.push({pid:next.pid,start:segStart,end:time,color:next.color});last=null;} } if(last){let lp=procs.find(p=>p.pid===last);timeline.push({pid:last,start:segStart,end:time,color:lp?.color});}
    } else if (algo === "priority_np") {
        let ct=0; while(ct<n) { let avail=procs.filter(p=>p.arrival<=time && !p.finished); if(!avail.length){time=Math.min(...procs.filter(p=>!p.finished).map(p=>p.arrival));continue;} avail.sort((a,b)=>a.priority-b.priority); let sel=avail[0]; let s=time; time+=sel.burst; timeline.push({pid:sel.pid,start:s,end:time,color:sel.color}); sel.startTime=s;sel.finishTime=time;sel.finished=true;ct++; }
    } else if (algo === "priority_p") {
        let last=null, segStart=0; while(procs.some(p=>p.remaining>0)) { let avail=procs.filter(p=>p.arrival<=time&&p.remaining>0); if(!avail.length){time=Math.min(...procs.filter(p=>p.remaining>0).map(p=>p.arrival));continue;} avail.sort((a,b)=>a.priority-b.priority); let best=avail[0]; if(last!==best.pid&&last!==null){let lp=procs.find(p=>p.pid===last);timeline.push({pid:last,start:segStart,end:time,color:lp?.color});} if(best.startTime===-1) best.startTime=time; let nxtArr=Math.min(...procs.filter(p=>p.remaining>0&&p.arrival>time).map(p=>p.arrival).concat([Infinity])); let exec=Math.min(best.remaining,nxtArr-time); if(exec<=0){time=nxtArr;continue;} last=best.pid;segStart=time;time+=exec;best.remaining-=exec; if(best.remaining===0){best.finishTime=time;timeline.push({pid:best.pid,start:segStart,end:time,color:best.color});last=null;} } if(last){let lp=procs.find(p=>p.pid===last);timeline.push({pid:last,start:segStart,end:time,color:lp?.color});}
    } else if (algo === "rr") {
        let rem=procs.map(p=>({...p,remaining:p.burst})); let queue=[]; let ct=0; let last=null; let segStart=0;
        while(rem.some(p=>p.remaining>0)){
            for(let p of rem.filter(p=>p.arrival<=time&&p.remaining>0&&!queue.includes(p)&&p.pid!=(queue[0]?.pid))) if(!queue.find(q=>q.pid===p.pid)) queue.push(p);
            if(!queue.length){let nxt=Math.min(...rem.filter(p=>p.remaining>0).map(p=>p.arrival));if(nxt>time){time=nxt;continue;}} 
            if(!queue.length) break;
            let curr=queue.shift();
            if(curr.startTime===-1) curr.startTime=time;
            let exec=Math.min(curr.remaining,quantum);
            if(last!==curr.pid&&last!==null){let lp=rem.find(p=>p.pid===last);timeline.push({pid:last,start:segStart,end:time,color:lp?.color});}
            last=curr.pid;segStart=time;time+=exec;curr.remaining-=exec;
            for(let p of rem) if(p.arrival>time-exec&&p.arrival<=time&&p.remaining>0&&!queue.find(q=>q.pid===p.pid)&&p.pid!==curr.pid) queue.push(p);
            if(curr.remaining===0){curr.finishTime=time;timeline.push({pid:curr.pid,start:segStart,end:time,color:curr.color});last=null;}
            else queue.push(curr);
        }
        if(last){let lp=rem.find(p=>p.pid===last);timeline.push({pid:last,start:segStart,end:time,color:lp?.color});}
        for(let p of procs) { let r=rem.find(r=>r.pid===p.pid); if(r){p.finishTime=r.finishTime;p.startTime=r.startTime;} }
    } else if (algo === "hrrn") {
        let ct=0; while(ct<n){ let avail=procs.filter(p=>p.arrival<=time&&!p.finished); if(!avail.length){time=Math.min(...procs.filter(p=>!p.finished).map(p=>p.arrival));continue;} for(let p of avail) p.rr=(time-p.arrival+p.burst)/p.burst; avail.sort((a,b)=>b.rr-a.rr); let sel=avail[0]; let s=time;time+=sel.burst;timeline.push({pid:sel.pid,start:s,end:time,color:sel.color});sel.startTime=s;sel.finishTime=time;sel.finished=true;ct++; }
    } else if (algo === "ljf_np") {
        let ct=0; while(ct<n){ let avail=procs.filter(p=>p.arrival<=time&&!p.finished); if(!avail.length){time=Math.min(...procs.filter(p=>!p.finished).map(p=>p.arrival));continue;} avail.sort((a,b)=>b.burst-a.burst); let sel=avail[0]; let s=time;time+=sel.burst;timeline.push({pid:sel.pid,start:s,end:time,color:sel.color});sel.startTime=s;sel.finishTime=time;sel.finished=true;ct++; }
    } else if (algo === "mlfq") {
        let rem=procs.map(p=>({...p,remaining:p.burst,level:0}));
        let queues=[[],[],[]], lastPid=null, segStart=0;
        let it=0;
        while(rem.some(p=>p.remaining>0)&&it<5000) {
            it++;
            for(let p of rem) if(p.arrival<=time&&p.remaining>0&&!queues[0].find(q=>q.pid===p.pid)&&!queues[1].find(q=>q.pid===p.pid)&&!queues[2].find(q=>q.pid===p.pid)) { if(!p.queued){queues[p.level||0].push(p);p.queued=true;} }
            let curr=null, ql=0;
            for(let l=0;l<3;l++){if(queues[l].length){curr=queues[l].shift();ql=l;break;}}
            if(!curr){let nxt=Math.min(...rem.filter(p=>p.remaining>0).map(p=>p.arrival));if(nxt>time){time=nxt;}continue;}
            let q=[1,2,4][ql]; let exec=Math.min(curr.remaining,q);
            if(lastPid!==curr.pid&&lastPid!==null){let lp=rem.find(p=>p.pid===lastPid);timeline.push({pid:lastPid,start:segStart,end:time,color:lp?.color});}
            if(curr.startTime===-1) curr.startTime=time;
            lastPid=curr.pid;segStart=time;time+=exec;curr.remaining-=exec;
            for(let p of rem) if(p.arrival>time-exec&&p.arrival<=time&&p.remaining>0&&!queues[0].find(q=>q.pid===p.pid)&&!queues[1].find(q=>q.pid===p.pid)&&!queues[2].find(q=>q.pid===p.pid)) {p.level=0;queues[0].push(p);}
            if(curr.remaining===0){curr.finishTime=time;timeline.push({pid:curr.pid,start:segStart,end:time,color:curr.color});lastPid=null;}
            else { curr.level=Math.min(ql+1,2); queues[curr.level].push(curr); }
        }
        if(lastPid){let lp=rem.find(p=>p.pid===lastPid);timeline.push({pid:lastPid,start:segStart,end:time,color:lp?.color});}
        for(let p of procs){let r=rem.find(r=>r.pid===p.pid);if(r){p.finishTime=r.finishTime;p.startTime=r.startTime;}}
    } else if (algo === "edf") {
        let rem=procs.map(p=>({...p,remaining:p.burst})); let last=null,segStart=0;
        while(rem.some(p=>p.remaining>0)){
            let avail=rem.filter(p=>p.arrival<=time&&p.remaining>0);
            if(!avail.length){time=Math.min(...rem.filter(p=>p.remaining>0).map(p=>p.arrival));continue;}
            avail.sort((a,b)=>a.deadline-b.deadline); let next=avail[0];
            if(last!==next.pid&&last!==null){let lp=rem.find(p=>p.pid===last);timeline.push({pid:last,start:segStart,end:time,color:lp?.color});}
            if(next.startTime===-1) next.startTime=time;
            let nxtArr=Math.min(...rem.filter(p=>p.remaining>0&&p.arrival>time).map(p=>p.arrival).concat([Infinity]));
            let exec=Math.min(next.remaining,nxtArr-time); if(exec<=0){time=nxtArr;continue;}
            last=next.pid;segStart=time;time+=exec;next.remaining-=exec;
            if(next.remaining===0){next.finishTime=time;timeline.push({pid:next.pid,start:segStart,end:time,color:next.color});last=null;}
        }
        if(last){let lp=rem.find(p=>p.pid===last);timeline.push({pid:last,start:segStart,end:time,color:lp?.color});}
        for(let p of procs){let r=rem.find(r=>r.pid===p.pid);if(r){p.finishTime=r.finishTime;p.startTime=r.startTime;}}
    }

    let finMap=new Map(), stMap=new Map();
    for(let s of timeline){if(!stMap.has(s.pid))stMap.set(s.pid,s.start);finMap.set(s.pid,s.end);}
    for(let p of procs){
        p.startTime=stMap.get(p.pid)??0;
        p.finishTime=finMap.get(p.pid)??p.burst;
        p.turnaround=p.finishTime-p.arrival;
        p.waitingTime=Math.max(0,p.turnaround-p.burst);
        p.responseTime=p.startTime-p.arrival;
    }
    return { timeline, procs };
}

function computeSchedulingWithQueueSnapshots(procList, algo, quantum) {
    const { timeline, procs } = computeSchedulingBasic(procList, algo, quantum);
    let snapshots = timeline.map((seg, i) => ({
        time: seg.start,
        queue: timeline.slice(i+1, i+4).map(s=>s.pid).filter((v,i,a)=>a.indexOf(v)===i),
        running: seg.pid
    }));
    return { timeline, procs, readySnapshots: snapshots };
}

// ========================= FIXED GANTT DRAWING (NO STRETCH) =========================
function drawGanttSegment(index, timeline, canvas) {
    if (!timeline.length || !canvas) return;
    const container = canvas.parentElement;
    const maxWidth = Math.min(container.clientWidth || 900, 1200);
    canvas.width = maxWidth;
    canvas.height = 220;
    canvas.style.height = '220px';
    canvas.style.width = '100%';
    
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(200,180,100,0.2)';
    ctx.lineWidth = 1;
    for(let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    const maxTime = Math.max(...timeline.map(s => s.end), 1);
    const startX = 10, endX = canvas.width - 10;
    const drawWidth = endX - startX;
    const scale = drawWidth / maxTime;
    const barH = 52, yBase = 70;

    let covered = [], prev = 0;
    for(let seg of timeline.slice(0, index + 1)) {
        if(seg.start > prev) covered.push([prev, seg.start]);
        prev = Math.max(prev, seg.end);
    }
    ctx.fillStyle = 'rgba(100,80,40,0.08)';
    for(let [s, e] of covered) {
        ctx.fillRect(startX + s * scale, yBase, (e - s) * scale, barH);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.font = '9px monospace';
        ctx.fillText('IDLE', startX + s * scale + 4, yBase + barH / 2 + 3);
        ctx.fillStyle = 'rgba(100,80,40,0.08)';
    }

    for (let i = 0; i <= index && i < timeline.length; i++) {
        let seg = timeline[i];
        let x = startX + seg.start * scale;
        let w = Math.max(2, (seg.end - seg.start) * scale);
        let color = seg.color || PROC_COLORS[i % PROC_COLORS.length];

        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(x + 2, yBase + 2, w, barH);

        let grad = ctx.createLinearGradient(x, yBase, x, yBase + barH);
        grad.addColorStop(0, lightenColor(color, 0.3));
        grad.addColorStop(0.5, color);
        grad.addColorStop(1, darkenColor(color, 0.2));
        ctx.fillStyle = grad;
        ctx.fillRect(x, yBase, w, barH);

        ctx.strokeStyle = darkenColor(color, 0.3);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, yBase, w, barH);

        if (i === index) {
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.fillRect(x, yBase, w, barH);
        }

        if (w > 20) {
            ctx.fillStyle = 'rgba(0,0,0,0.8)';
            ctx.font = `bold ${Math.min(14, w / 2)}px 'Share Tech Mono'`;
            ctx.textAlign = 'center';
            ctx.fillText(seg.pid, x + w / 2, yBase + barH / 2 + 5);
            ctx.textAlign = 'left';
        }

        ctx.fillStyle = '#5a3e10';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(seg.start.toFixed(0), x, yBase + barH + 14);
        if (i === timeline.length - 1 || i === index) {
            ctx.fillText(seg.end.toFixed(0), x + w, yBase + barH + 14);
        }
        ctx.textAlign = 'left';
    }

    ctx.strokeStyle = '#8a6830';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, yBase + barH + 2);
    ctx.lineTo(endX, yBase + barH + 2);
    ctx.stroke();

    ctx.fillStyle = '#3a2810';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`GANTT CHART  |  step ${index + 1}/${timeline.length}  |  t=${timeline[Math.min(index, timeline.length - 1)]?.end}`, startX, 22);

    let prog = ((index + 1) / timeline.length) * drawWidth;
    ctx.fillStyle = 'rgba(80,180,80,0.2)';
    ctx.fillRect(startX, yBase - 18, prog, 8);
    ctx.strokeStyle = '#4a8030';
    ctx.lineWidth = 1;
    ctx.strokeRect(startX, yBase - 18, drawWidth, 8);
}

function lightenColor(hex, amt) {
    try {
        let r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
        r=Math.min(255,r+Math.round(255*amt)); g=Math.min(255,g+Math.round(255*amt)); b=Math.min(255,b+Math.round(255*amt));
        return `rgb(${r},${g},${b})`;
    } catch(e){return hex;}
}
function darkenColor(hex, amt) {
    try {
        let r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
        r=Math.max(0,r-Math.round(255*amt)); g=Math.max(0,g-Math.round(255*amt)); b=Math.max(0,b-Math.round(255*amt));
        return `rgb(${r},${g},${b})`;
    } catch(e){return hex;}
}

function updateReadyQueueAndState(snapshot) {
    const readyDiv = document.getElementById("readyQueueList");
    if (snapshot) {
        let html = (snapshot.queue||[]).map(pid=>`<span>📌 ${pid}</span>`).join('');
        readyDiv.innerHTML = html || '<span style="opacity:0.5">— empty —</span>';
        document.getElementById("currentRunning").innerHTML = `🏃 RUNNING: <strong>${snapshot.running||"none"}</strong>`;
        drawProcessStateDiagram(snapshot.running);
        updateLiveMetrics(snapshot);
    }
}

function updateLiveMetrics(snapshot) {
    const el = document.getElementById('liveMetrics');
    if (!el || !currentScheduleProcs.length) return;
    let doneCount = currentTimeline.filter((s,i)=>i<=currentAnimIndex&&currentTimeline.findIndex(t=>t.pid===s.pid&&t.end===s.end)===i).length;
    let elapsed = currentTimeline[Math.min(currentAnimIndex,currentTimeline.length-1)]?.end || 0;
    el.innerHTML = `
        ⏱️ Time: ${elapsed}<br>
        🏃 CPU: ${snapshot.running||'IDLE'}<br>
        📋 Queue: ${(snapshot.queue||[]).length} proc(s)<br>
        ✅ Completed: ${doneCount}/${processes.length}
    `;
    let prog = ((currentAnimIndex+1)/Math.max(1,currentTimeline.length))*100;
    document.getElementById('timelineProgress').style.width = prog + '%';
    document.getElementById('simClock').textContent = `⏱️ Sim time: ${elapsed}`;
}

function drawProcessStateDiagram(runningPid) {
    const canvas = document.getElementById("stateDiagramCanvas");
    if (!canvas) return;
    canvas.width = canvas.offsetWidth || 280;
    canvas.height = 100;
    canvas.style.height = '100px';
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1e2a1e'; ctx.fillRect(0,0,canvas.width,canvas.height);

    const states = [{name:"NEW",color:"#6080a0"},{name:"READY",color:"#8a9c60"},{name:"RUNNING",color:"#e08040"},{name:"WAITING",color:"#8040a0"},{name:"DONE",color:"#408050"}];
    const stepX = canvas.width/5.5; const startX = 20;

    for(let i=0;i<states.length;i++){
        let x=startX+i*stepX, y=35, w=stepX-6, h=28;
        let isActive = states[i].name==="RUNNING" && !!runningPid;
        ctx.fillStyle = isActive ? states[i].color : darkenColor(states[i].color,0.2);
        ctx.beginPath();
        roundRect(ctx, x, y, w, h, 6); ctx.fill();
        if(isActive){ctx.strokeStyle='#ffcc44'; ctx.lineWidth=2; ctx.stroke();}
        ctx.fillStyle = isActive ? '#fff' : 'rgba(255,255,255,0.6)';
        ctx.font = `${isActive?'bold ':''}9px monospace`;
        ctx.textAlign='center';
        ctx.fillText(states[i].name, x+w/2, y+h/2+4);
        if(states[i].name==="RUNNING"&&runningPid&&isActive){
            ctx.font='bold 8px monospace'; ctx.fillStyle='#ffe060';
            ctx.fillText(`[${runningPid}]`, x+w/2, y+h+12);
        }
        ctx.textAlign='left';
        if(i<states.length-1){ctx.strokeStyle='rgba(255,220,80,0.4)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+w,y+h/2);ctx.lineTo(x+stepX,y+h/2);ctx.stroke();}
    }
}
function roundRect(ctx, x,y,w,h,r){
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arcTo(x+w,y,x+w,y+r,r);ctx.lineTo(x+w,y+h-r);ctx.arcTo(x+w,y+h,x+w-r,y+h,r);ctx.lineTo(x+r,y+h);ctx.arcTo(x,y+h,x,y+h-r,r);ctx.lineTo(x,y+r);ctx.arcTo(x,y,x+r,y,r);ctx.closePath();
}

// ========================= ANIMATION =========================
function startAnimation() {
    if (!currentTimeline.length) return;
    if (animationInterval) clearInterval(animationInterval);
    isPlaying = true; playPauseBtn.textContent = '⏸ PAUSE';
    animationInterval = setInterval(() => {
        if (currentAnimIndex < currentTimeline.length - 1) {
            currentAnimIndex++;
            drawGanttSegment(currentAnimIndex, currentTimeline, ganttCanvas);
            if (currentReadyQueueSnapshots[currentAnimIndex]) updateReadyQueueAndState(currentReadyQueueSnapshots[currentAnimIndex]);
            if (timelineSlider) timelineSlider.value = currentAnimIndex;
        } else { stopAnimation(); }
    }, animationSpeed);
}
function stopAnimation() {
    if (animationInterval) { clearInterval(animationInterval); animationInterval = null; }
    isPlaying = false; if(playPauseBtn) playPauseBtn.textContent = '▶ PLAY';
}
function resetAnimation(timeline, snapshots) {
    stopAnimation(); currentAnimIndex = 0;
    if (timeline.length) {
        drawGanttSegment(0, timeline, ganttCanvas);
        if (snapshots?.[0]) updateReadyQueueAndState(snapshots[0]);
        if (timelineSlider) { timelineSlider.max = timeline.length-1; timelineSlider.value = 0; }
    }
}

// ========================= RUN SCHEDULING =========================
function runScheduling() {
    const algo = document.getElementById("algoSelect").value;
    const quantum = parseInt(document.getElementById("timeQuantum").value) || 3;
    const procList = processes.map(p=>({...p}));
    if (!procList.length) { alert("Add at least one process!"); return; }
    const { timeline, procs, readySnapshots } = computeSchedulingWithQueueSnapshots(procList, algo, quantum);
    currentTimeline = timeline; currentScheduleProcs = procs; currentReadyQueueSnapshots = readySnapshots;
    resetAnimation(timeline, readySnapshots);

    let totalWT = procs.reduce((s,p)=>s+p.waitingTime,0);
    let totalTAT = procs.reduce((s,p)=>s+p.turnaround,0);
    let totalRT = procs.reduce((s,p)=>s+p.responseTime,0);
    let n = procs.length;
    let maxTime = Math.max(...timeline.map(s=>s.end),1);
    let cpuBusyTime = timeline.reduce((s,seg)=>s+(seg.end-seg.start),0);
    let utilization = ((cpuBusyTime/maxTime)*100).toFixed(1);
    let throughput = (n/maxTime).toFixed(3);

    const statsDiv = document.getElementById("cpuStats");
    statsDiv.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card"><div class="stat-value">${(totalWT/n).toFixed(2)}</div><div class="stat-label">AVG WAIT TIME</div></div>
            <div class="stat-card"><div class="stat-value">${(totalTAT/n).toFixed(2)}</div><div class="stat-label">AVG TURNAROUND</div></div>
            <div class="stat-card"><div class="stat-value">${(totalRT/n).toFixed(2)}</div><div class="stat-label">AVG RESPONSE</div></div>
            <div class="stat-card"><div class="stat-value">${utilization}%</div><div class="stat-label">CPU UTILIZATION</div></div>
            <div class="stat-card"><div class="stat-value">${throughput}</div><div class="stat-label">THROUGHPUT (/t)</div></div>
            <div class="stat-card"><div class="stat-value">${maxTime}</div><div class="stat-label">MAKESPAN</div></div>
        </div>
        <div class="proc-badges">
            ${procs.map(p=>`<span class="proc-badge" style="background:${p.color}22;border-color:${p.color}66">
                <span class="pid-dot" style="background:${p.color}"></span>
                ${p.pid} | WT:${p.waitingTime.toFixed(1)} TAT:${p.turnaround.toFixed(1)} RT:${p.responseTime.toFixed(1)}
            </span>`).join('')}
        </div>`;

    document.getElementById('metricsChartsRow').style.display = 'flex';
    drawMiniChart('waitingTimeChart', procs.map(p=>p.pid), procs.map(p=>p.waitingTime), procs.map(p=>p.color), 'Waiting Time');
    drawMiniChart('turnaroundChart', procs.map(p=>p.pid), procs.map(p=>p.turnaround), procs.map(p=>p.color), 'Turnaround Time');
    drawUtilizationChart(timeline, maxTime);
    document.getElementById('statusMsg').textContent = `🟢 ${algo.toUpperCase()} — ${n} processes scheduled`;
}

// ========== FIXED MINI CHARTS (NO VERTICAL EXPANSION) ==========
function drawMiniChart(id, labels, data, colors, label) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const container = canvas.parentElement;
    const fixedHeight = 120;
    canvas.height = fixedHeight;
    canvas.style.height = `${fixedHeight}px`;
    canvas.width = container.clientWidth - 20 || 300;
    canvas.style.width = '100%';
    
    const ctx = canvas.getContext('2d');
    if (canvas._chart) canvas._chart.destroy();
    
    canvas._chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label,
                data,
                backgroundColor: colors.map(c => c + 'cc'),
                borderColor: colors,
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { ticks: { font: { family: 'monospace', size: 9 } } },
                x: { ticks: { font: { family: 'monospace', size: 9 } } }
            }
        }
    });
}

// ========== FIXED UTILIZATION CHART ==========
function drawUtilizationChart(timeline, maxTime) {
    const canvas = document.getElementById('utilizationChart');
    if (!canvas) return;
    const container = canvas.parentElement;
    const fixedHeight = 120;
    canvas.height = fixedHeight;
    canvas.style.height = `${fixedHeight}px`;
    canvas.width = container.clientWidth - 20 || 300;
    canvas.style.width = '100%';
    
    const ctx = canvas.getContext('2d');
    if (canvas._chart) canvas._chart.destroy();
    
    let buckets = 10, bucketSize = maxTime / buckets;
    let utilData = Array(buckets).fill(0);
    let labels = [];
    for (let i = 0; i < buckets; i++) {
        let lo = i * bucketSize, hi = (i + 1) * bucketSize;
        labels.push(lo.toFixed(0) + '-' + hi.toFixed(0));
        for (let seg of timeline) {
            let overlap = Math.min(seg.end, hi) - Math.max(seg.start, lo);
            if (overlap > 0) utilData[i] += overlap;
        }
        utilData[i] = Math.min(100, (utilData[i] / bucketSize) * 100);
    }
    
    canvas._chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'CPU Util %',
                data: utilData,
                fill: true,
                backgroundColor: 'rgba(80,180,80,0.2)',
                borderColor: '#4caf50',
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { min: 0, max: 100, ticks: { font: { family: 'monospace', size: 9 } } },
                x: { ticks: { font: { family: 'monospace', size: 8 } } }
            }
        }
    });
}

// ========================= DISK SCHEDULING =========================
function computeDiskMovement(algo, start, requests, maxTrack) {
    let req=[...requests], movement=0, tracks=[start];
    if(algo==="fcfs"){
        for(let r of req){movement+=Math.abs(r-tracks[tracks.length-1]);tracks.push(r);}
    } else if(algo==="sstf"){
        let rem=[...req]; let cur=start;
        while(rem.length){rem.sort((a,b)=>Math.abs(a-cur)-Math.abs(b-cur)); let next=rem.shift();movement+=Math.abs(next-cur);cur=next;tracks.push(cur);}
    } else if(algo==="scan"){
        let s=[...req].sort((a,b)=>a-b); let right=s.filter(t=>t>=start); let left=s.filter(t=>t<start).reverse();
        for(let t of right){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}
        movement+=Math.abs(maxTrack-tracks[tracks.length-1]); tracks.push(maxTrack);
        for(let t of left){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}
    } else if(algo==="cscan"){
        let s=[...req].sort((a,b)=>a-b); let right=s.filter(t=>t>=start); let left=s.filter(t=>t<start);
        for(let t of right){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}
        movement+=Math.abs(maxTrack-tracks[tracks.length-1]);tracks.push(maxTrack);
        movement+=maxTrack; tracks.push(0);
        for(let t of left){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}
    } else if(algo==="look"){
        let s=[...req].sort((a,b)=>a-b); let right=s.filter(t=>t>=start); let left=s.filter(t=>t<start).reverse();
        for(let t of right){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}
        for(let t of left){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}
    } else if(algo==="clook"){
        let s=[...req].sort((a,b)=>a-b); let right=s.filter(t=>t>=start); let left=s.filter(t=>t<start);
        for(let t of right){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}
        if(left.length){movement+=Math.abs(left[0]-tracks[tracks.length-1]);tracks.push(left[0]);
        for(let t of left.slice(1)){movement+=Math.abs(t-tracks[tracks.length-1]);tracks.push(t);}}
    }
    return { tracks, movement };
}

let diskTracks=[], diskAnimIdx=0, diskTimer=null, diskRequests=[], diskStart=50, diskMaxTrack=199;
function runDiskSimulation() {
    const algo=document.getElementById("diskAlgoSelect").value;
    diskStart=parseInt(document.getElementById("diskStart").value)||50;
    diskMaxTrack=parseInt(document.getElementById("diskMax").value)||199;
    let reqStr=document.getElementById("diskRequests").value;
    diskRequests=reqStr.split(',').map(v=>parseInt(v.trim())).filter(v=>!isNaN(v));
    if(!diskRequests.length) diskRequests=[50];
    let {tracks, movement}=computeDiskMovement(algo, diskStart, diskRequests, diskMaxTrack);
    diskTracks=tracks;
    document.getElementById("diskStats").innerHTML=`📀 Algorithm: <strong>${algo.toUpperCase()}</strong> | Total seek: <strong>${movement}</strong> tracks | Order: ${tracks.join(" → ")}`;
    animateDiskArm(); drawDiskPath(tracks);
}

let diskArmPos=0;
function animateDiskArm() {
    if(diskTimer) clearInterval(diskTimer);
    let idx=0;
    drawDiskArm(diskTracks[0]);
    diskTimer=setInterval(()=>{
        if(idx<diskTracks.length-1){idx++;drawDiskArm(diskTracks[idx]);}
        else clearInterval(diskTimer);
    }, 300);
}
function drawDiskArm(currentTrack) {
    const canvas=document.getElementById("diskCanvas"); if(!canvas) return;
    canvas.width=canvas.offsetWidth||900; canvas.height=180;
    canvas.style.height='180px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#1a1810'; ctx.fillRect(0,0,canvas.width,canvas.height);

    let cX=canvas.width/2, cY=90, outerR=70, innerR=20;
    let grad=ctx.createRadialGradient(cX,cY,innerR,cX,cY,outerR);
    grad.addColorStop(0,'#2a2a2a'); grad.addColorStop(0.7,'#1a1a1a'); grad.addColorStop(1,'#303030');
    ctx.beginPath(); ctx.arc(cX,cY,outerR,0,2*Math.PI); ctx.fillStyle=grad; ctx.fill();
    ctx.strokeStyle='#555'; ctx.lineWidth=2; ctx.stroke();

    for(let i=1;i<=5;i++){
        ctx.beginPath(); ctx.arc(cX,cY,innerR+(outerR-innerR)*i/6,0,2*Math.PI);
        ctx.strokeStyle='rgba(255,255,255,0.05)'; ctx.lineWidth=1; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cX,cY,innerR,0,2*Math.PI); ctx.fillStyle='#0a0a0a'; ctx.fill();

    let trackFrac=(currentTrack/diskMaxTrack);
    let armX=40+trackFrac*(canvas.width-80);
    ctx.strokeStyle='#ffaa44'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(armX,0); ctx.lineTo(armX,180); ctx.stroke();
    ctx.fillStyle='#ffaa44'; ctx.beginPath(); ctx.arc(armX,90,8,0,2*Math.PI); ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='bold 9px monospace'; ctx.textAlign='center';
    ctx.fillText('R/W',armX,93); ctx.textAlign='left';

    ctx.fillStyle='#6a5a30'; ctx.font='8px monospace';
    for(let t=0;t<=diskMaxTrack;t+=Math.floor(diskMaxTrack/10)){
        let x=40+((t/diskMaxTrack)*(canvas.width-80));
        ctx.fillStyle='rgba(200,180,100,0.3)'; ctx.fillRect(x,160,1,15);
        ctx.fillStyle='#a09060'; ctx.fillText(t,x-6,178);
    }
    for(let r of diskRequests){
        let rx=40+(r/diskMaxTrack)*(canvas.width-80);
        ctx.fillStyle='rgba(100,200,255,0.6)'; ctx.beginPath(); ctx.arc(rx,20,4,0,2*Math.PI); ctx.fill();
    }
    ctx.fillStyle='#c0a060'; ctx.font='bold 11px monospace';
    ctx.fillText(`Track: ${currentTrack}`, 10, 20);
}

// ========== FIXED DISK PATH DRAWING ==========
function drawDiskPath(tracks) {
    const canvas = document.getElementById("diskPathCanvas");
    if (!canvas) return;
    canvas.width = canvas.offsetWidth || 900;
    canvas.height = 180;
    canvas.style.height = '180px';
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let padL = 40, padR = 15, padT = 20, padB = 30;
    let w = canvas.width - padL - padR, h = canvas.height - padT - padB;

    ctx.strokeStyle = '#8a6830';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + h);
    ctx.lineTo(padL + w, padT + h);
    ctx.stroke();

    ctx.fillStyle = '#5a3e10';
    ctx.font = '9px monospace';
    for (let t = 0; t <= diskMaxTrack; t += Math.floor(diskMaxTrack / 8)) {
        let x = padL + (t / diskMaxTrack) * w;
        ctx.fillText(t, x - 8, padT + h + 12);
        ctx.strokeStyle = 'rgba(0,0,0,0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + h);
        ctx.stroke();
    }
    ctx.save();
    ctx.translate(12, padT + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Time →', 0, 0);
    ctx.restore();

    ctx.strokeStyle = '#e05020';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 2]);
    ctx.beginPath();
    for (let i = 0; i < tracks.length; i++) {
        let x = padL + (tracks[i] / diskMaxTrack) * w;
        let y = padT + (i / (tracks.length - 1 || 1)) * h;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < tracks.length; i++) {
        let x = padL + (tracks[i] / diskMaxTrack) * w;
        let y = padT + (i / (tracks.length - 1 || 1)) * h;
        ctx.fillStyle = i === 0 ? '#2060d0' : '#e05020';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = '#2a1a08';
        ctx.font = '8px monospace';
        ctx.fillText(tracks[i], x + 5, y + 4);
    }
}

function compareAllDisk() {
    let start=parseInt(document.getElementById("diskStart").value)||50;
    let maxTrack=parseInt(document.getElementById("diskMax").value)||199;
    let reqStr=document.getElementById("diskRequests").value;
    let reqs=reqStr.split(',').map(v=>parseInt(v.trim())).filter(v=>!isNaN(v));
    let algos=['fcfs','sstf','scan','cscan','look','clook'];
    let movements=algos.map(a=>computeDiskMovement(a,start,reqs,maxTrack).movement);
    document.getElementById('diskCompareArea').style.display='block';
    const canvas=document.getElementById('diskCompareChart'); if(!canvas) return;
    if(canvas._chart) canvas._chart.destroy();
    canvas._chart=new Chart(canvas.getContext('2d'),{
        type:'bar',
        data:{labels:algos.map(a=>a.toUpperCase()),datasets:[{label:'Total Seek Movement',data:movements,backgroundColor:PROC_COLORS.slice(0,algos.length).map(c=>c+'cc'),borderColor:PROC_COLORS.slice(0,algos.length),borderWidth:2}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{ticks:{font:{family:'monospace'}}}}}
    });
}

// ========================= PAGING =========================
function runPaging() {
    let algo=document.getElementById("pageAlgoSelect").value;
    let frames=parseInt(document.getElementById("frameCount").value);
    let refStr=document.getElementById("refString").value.split(',').map(v=>parseInt(v.trim())).filter(v=>!isNaN(v));
    if(!refStr.length) return;
    let {steps, faults, faultMask}=simulatePaging(refStr, frames, algo);
    drawPagingVisualization(steps, refStr, frames, faultMask);
    drawPagingHeatmap(refStr, faultMask);
    document.getElementById("pagingStats").innerHTML=`📄 Algorithm: <strong>${algo.toUpperCase()}</strong> | Page Faults: <strong>${faults}</strong>/${refStr.length} | Fault Rate: <strong>${((faults/refStr.length)*100).toFixed(1)}%</strong> | Hits: <strong>${refStr.length-faults}</strong>`;
}

function simulatePaging(refStr, frames, algo) {
    let mem=[], faults=0, steps=[], faultMask=[];
    let freq={}, accessOrder=[];
    for(let i=0;i<refStr.length;i++){
        let page=refStr[i]; freq[page]=(freq[page]||0)+1;
        let hit=mem.includes(page);
        if(!hit){
            faults++;
            if(mem.length>=frames){
                if(algo==='fifo') mem.shift();
                else if(algo==='lru') mem.splice(mem.indexOf(mem.find(p=>!accessOrder.slice(0,i).filter((x,j)=>accessOrder.slice(0,i).lastIndexOf(x)===j).includes(p))||mem[0]),1);
                else if(algo==='optimal'){
                    let victims=mem.map(p=>{let nxt=refStr.indexOf(p,i+1); return nxt===-1?Infinity:nxt;});
                    mem.splice(victims.indexOf(Math.max(...victims)),1);
                } else if(algo==='lru'){
                    let oldest=mem.reduce((o,p)=>{let li=accessOrder.lastIndexOf(p); return li<accessOrder.lastIndexOf(o)?p:o},mem[0]);
                    mem.splice(mem.indexOf(oldest),1);
                } else if(algo==='clock'){
                    mem.shift();
                } else if(algo==='lfu'){
                    let lf=mem.reduce((o,p)=>(freq[p]||0)<(freq[o]||0)?p:o,mem[0]);
                    mem.splice(mem.indexOf(lf),1);
                } else mem.shift();
            }
            mem.push(page);
        } else {
            if(algo==='lru'){let idx=mem.indexOf(page);mem.splice(idx,1);mem.push(page);}
        }
        accessOrder.push(page);
        steps.push([...mem]); faultMask.push(!hit);
    }
    return {steps, faults, faultMask};
}

// ========== FIXED PAGING VISUALIZATION ==========
function drawPagingVisualization(steps, refStr, frames, faultMask) {
    const canvas = document.getElementById("pagingCanvas");
    if (!canvas) return;
    canvas.width = canvas.offsetWidth || 900;
    canvas.height = 200;
    canvas.style.height = '200px';
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let n = refStr.length;
    let cellW = Math.max(28, Math.floor((canvas.width - 20) / n));
    let padX = 10;
    for (let i = 0; i < n; i++) {
        let x = padX + i * cellW;
        let refColor = faultMask[i] ? '#c84020' : '#206040';
        ctx.fillStyle = refColor;
        ctx.fillRect(x, 5, cellW - 2, 22);
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${Math.min(11, cellW - 4)}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(refStr[i], x + cellW / 2, 20);
        ctx.textAlign = 'left';
        if (faultMask[i]) {
            ctx.fillStyle = 'rgba(200,60,20,0.15)';
            ctx.fillRect(x, 5, cellW - 2, canvas.height - 10);
            ctx.fillStyle = '#c84020';
            ctx.font = '8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('F', x + cellW / 2, canvas.height - 8);
            ctx.textAlign = 'left';
        }
        let mem = steps[i];
        for (let f = 0; f < frames; f++) {
            let fy = 32 + f * 30;
            let pageVal = mem[f];
            if (pageVal !== undefined) {
                let isNew = i > 0 && !steps[i - 1].includes(pageVal);
                ctx.fillStyle = isNew ? '#e08030' : '#4a7030';
                ctx.fillRect(x + 2, fy, cellW - 4, 26);
                ctx.fillStyle = '#fff';
                ctx.font = `bold ${Math.min(12, cellW - 4)}px monospace`;
                ctx.textAlign = 'center';
                ctx.fillText(pageVal, x + cellW / 2, fy + 17);
                ctx.textAlign = 'left';
            } else {
                ctx.fillStyle = 'rgba(0,0,0,0.05)';
                ctx.fillRect(x + 2, fy, cellW - 4, 26);
            }
            ctx.strokeStyle = 'rgba(100,80,40,0.2)';
            ctx.lineWidth = 0.5;
            ctx.strokeRect(x + 2, fy, cellW - 4, 26);
        }
    }
    ctx.fillStyle = '#5a3e10';
    ctx.font = '9px monospace';
    for (let f = 0; f < frames; f++) {
        ctx.fillText(`F${f}`, 2, 32 + f * 30 + 17);
    }
}

function drawPagingHeatmap(refStr, faultMask) {
    const canvas=document.getElementById("pagingHeatmap"); if(!canvas) return;
    canvas.width=canvas.offsetWidth||450; canvas.height=200;
    canvas.style.height='200px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fffaf0'; ctx.fillRect(0,0,canvas.width,canvas.height);

    let winSize=Math.max(3,Math.floor(refStr.length/8));
    let cols=refStr.length;
    let cellW=Math.floor(canvas.width/cols);
    ctx.fillStyle='#5a3e10'; ctx.font='9px monospace'; ctx.fillText('FAULT HEATMAP (red=fault, green=hit)',4,14);

    for(let i=0;i<cols;i++){
        let x=i*cellW;
        let r=faultMask[i]?200:30, g=faultMask[i]?50:160, b=20;
        let alpha=0.7+0.3*Math.sin(i);
        ctx.fillStyle=`rgba(${r},${g},${b},${alpha})`;
        ctx.fillRect(x+1,20,cellW-1,30);
    }

    let pageCounts={};
    refStr.forEach(p=>{pageCounts[p]=(pageCounts[p]||0)+1;});
    let maxCount=Math.max(...Object.values(pageCounts));
    let pages=Object.keys(pageCounts).sort();
    let barW=Math.floor((canvas.width-20)/pages.length);
    ctx.fillStyle='#3a2810'; ctx.font='bold 10px monospace'; ctx.fillText('PAGE FREQUENCY:',4,72);
    pages.forEach((p,i)=>{
        let x=i*barW+10; let count=pageCounts[p];
        let barH=(count/maxCount)*(canvas.height-100);
        let col=PROC_COLORS[parseInt(p)%PROC_COLORS.length]||'#4a7030';
        ctx.fillStyle=col+'cc'; ctx.fillRect(x,canvas.height-barH-25,barW-3,barH);
        ctx.strokeStyle=col; ctx.lineWidth=1; ctx.strokeRect(x,canvas.height-barH-25,barW-3,barH);
        ctx.fillStyle='#2a1a08'; ctx.font='9px monospace'; ctx.textAlign='center';
        ctx.fillText(p,x+barW/2,canvas.height-10);
        ctx.fillText(count,x+barW/2,canvas.height-barH-28);
        ctx.textAlign='left';
    });
}

function comparePageAlgorithms() {
    let frames=parseInt(document.getElementById("frameCount").value);
    let refStr=document.getElementById("refString").value.split(',').map(v=>parseInt(v.trim())).filter(v=>!isNaN(v));
    let algos=['fifo','lru','optimal','clock','lfu'];
    let faults=algos.map(a=>simulatePaging(refStr,frames,a).faults);
    document.getElementById('pageCompareArea').style.display='block';
    const canvas=document.getElementById('pageCompareChart'); if(!canvas) return;
    if(canvas._chart) canvas._chart.destroy();
    canvas._chart=new Chart(canvas.getContext('2d'),{
        type:'bar',
        data:{labels:algos.map(a=>a.toUpperCase()),datasets:[{label:'Page Faults',data:faults,backgroundColor:PROC_COLORS.slice(0,algos.length).map(c=>c+'cc'),borderColor:PROC_COLORS.slice(0,algos.length),borderWidth:2}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{ticks:{font:{family:'monospace'}}}}}
    });
}

// ========================= SEGMENTATION =========================
let segments=[];
function initSegmentation(){
    segments=[];
    let total=parseInt(document.getElementById('totalMemKB').value)||1024;
    segments.push({name:'FREE',base:0,size:total,type:'free'});
    drawSegCanvas();
}
function addSegment(){
    let total=parseInt(document.getElementById('totalMemKB').value)||1024;
    let free=segments.filter(s=>s.type==='free').sort((a,b)=>b.size-a.size)[0];
    if(!free||free.size<10){alert("No free space!");return;}
    let names=['Stack','Heap','Code','Data','BSS','Shared'];
    let name=names[segments.filter(s=>s.type!=='free').length%names.length];
    let size=Math.floor(Math.random()*(Math.min(200,free.size-10)))+10;
    let idx=segments.indexOf(free);
    segments.splice(idx,1,
        {name,base:free.base,size,type:'alloc',color:PROC_COLORS[segments.filter(s=>s.type!=='free').length%PROC_COLORS.length]},
        {name:'FREE',base:free.base+size,size:free.size-size,type:'free'}
    );
    drawSegCanvas(); renderSegTable();
}
function compactMemory(){
    let allocated=segments.filter(s=>s.type!=='free');
    let freeSize=segments.filter(s=>s.type==='free').reduce((a,s)=>a+s.size,0);
    let base=0; let newSegs=[];
    for(let s of allocated){newSegs.push({...s,base}); base+=s.size;}
    if(freeSize>0) newSegs.push({name:'FREE',base,size:freeSize,type:'free'});
    segments=newSegs; drawSegCanvas(); renderSegTable();
}
function randomFillSeg(){
    segments=[];
    let total=parseInt(document.getElementById('totalMemKB').value)||1024;
    segments.push({name:'FREE',base:0,size:total,type:'free'});
    let n=Math.floor(Math.random()*4)+3;
    for(let i=0;i<n;i++) addSegment();
}
function drawSegCanvas(){
    const canvas=document.getElementById('segCanvas'); if(!canvas) return;
    canvas.width=canvas.offsetWidth||700; canvas.height=320;
    canvas.style.height='320px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fffaf0'; ctx.fillRect(0,0,canvas.width,canvas.height);
    let total=segments.reduce((a,s)=>a+s.size,0);
    let barW=60, padY=20;
    let barH=canvas.height-padY*2;
    let y=padY;
    for(let s of segments){
        let h=Math.max(2,(s.size/total)*barH);
        ctx.fillStyle=s.type==='free'?'#d0c890':s.color||'#4a7030';
        ctx.fillRect(20,y,barW,h);
        ctx.strokeStyle='rgba(0,0,0,0.2)'; ctx.lineWidth=1; ctx.strokeRect(20,y,barW,h);
        ctx.fillStyle='#1a1208'; ctx.font=`${h>16?'bold ':''}${Math.min(11,h/2)}px monospace`;
        if(h>12){ctx.fillText(s.name.slice(0,8),85,y+h/2+4); ctx.fillStyle='#5a4820'; ctx.font='9px monospace'; ctx.fillText(`${s.base}–${s.base+s.size} (${s.size}KB)`,85,y+h/2+16);}
        ctx.strokeStyle='rgba(100,80,40,0.3)'; ctx.setLineDash([2,2]);
        ctx.beginPath(); ctx.moveTo(20+barW+2,y); ctx.lineTo(80,y); ctx.stroke();
        ctx.setLineDash([]);
        y+=h;
    }
    let freeSize=segments.filter(s=>s.type==='free').reduce((a,s)=>a+s.size,0);
    let fragmentation=(segments.filter(s=>s.type==='free').length>1)?(1-(Math.max(...segments.filter(s=>s.type==='free').map(s=>s.size))/freeSize))*100:0;
    document.getElementById('segStats').innerHTML=`Total: ${total}KB | Free: ${freeSize}KB | Fragmentation: ${fragmentation.toFixed(1)}%`;
}
function renderSegTable(){
    const div=document.getElementById('segTableDiv'); if(!div) return;
    div.innerHTML=`<table class="retro-table"><thead><tr><th>#</th><th>NAME</th><th>BASE</th><th>SIZE</th><th>TYPE</th></tr></thead><tbody>
    ${segments.map((s,i)=>`<tr><td>${i}</td><td>${s.name}</td><td>${s.base}</td><td>${s.size}</td><td style="color:${s.type==='free'?'#8a6010':'#2a6020'}">${s.type.toUpperCase()}</td></tr>`).join('')}
    </tbody></table>`;
}

// ========================= VIRTUAL MEMORY MAP =========================
const vmapLayouts = {
    0:[{name:'Stack',size:128,color:'#e05020'},{name:'[Stack Guard]',size:4,color:'#603020'},{name:'Shared Libs',size:256,color:'#6050c0'},{name:'[Gap]',size:200,color:'#c8b870'},{name:'Heap',size:192,color:'#20a060'},{name:'BSS',size:64,color:'#2080c0'},{name:'Data',size:80,color:'#e0a020'},{name:'Text (Code)',size:120,color:'#4080e0'}],
    1:[{name:'Stack',size:64,color:'#e05020'},{name:'Kernel Space',size:128,color:'#8040c0'},{name:'Heap',size:200,color:'#20a060'},{name:'mmap Region',size:150,color:'#c04080'},{name:'Data',size:60,color:'#e0a020'},{name:'Text',size:100,color:'#4080e0'}],
    2:[{name:'Stack x4',size:200,color:'#e05020'},{name:'Game Assets',size:512,color:'#d0a030'},{name:'Engine Code',size:256,color:'#4080e0'},{name:'Physics Heap',size:128,color:'#20a060'}],
    3:[{name:'Stack',size:80,color:'#e05020'},{name:'Custom Heap',size:300,color:'#20a060'},{name:'Shared Mem',size:120,color:'#8040c0'},{name:'Code',size:100,color:'#4080e0'}]
};
function drawVirtualMap(){
    const canvas=document.getElementById('virtualMapCanvas'); if(!canvas) return;
    canvas.width=canvas.offsetWidth||900; canvas.height=340;
    canvas.style.height='340px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fffaf0'; ctx.fillRect(0,0,canvas.width,canvas.height);
    let procIdx=document.getElementById('virtualProcSelect').selectedIndex;
    let layout=vmapLayouts[procIdx]||vmapLayouts[0];
    let total=layout.reduce((a,s)=>a+s.size,0);
    let padX=120, padY=10; let drawH=canvas.height-padY*2; let barW=120;
    let y=padY+drawH;
    let baseAddr=0xFFFF;
    ctx.fillStyle='#5a3e10'; ctx.font='bold 11px monospace';
    ctx.fillText('HIGH ADDR',padX+barW+10,padY+10);
    ctx.fillText('LOW ADDR',padX+barW+10,canvas.height-padY-5);
    ctx.strokeStyle='#8a6830'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(padX+barW+5,padY+15); ctx.lineTo(padX+barW+5,canvas.height-padY-10); ctx.stroke();
    for(let s of layout){
        let h=Math.max(4,(s.size/total)*drawH);
        y-=h;
        let grad=ctx.createLinearGradient(padX,y,padX+barW,y);
        grad.addColorStop(0,s.color+'aa'); grad.addColorStop(1,s.color+'dd');
        ctx.fillStyle=grad; ctx.fillRect(padX,y,barW,h);
        ctx.strokeStyle=darkenColor(s.color,0.2); ctx.lineWidth=1; ctx.strokeRect(padX,y,barW,h);
        if(h>14){
            ctx.fillStyle='rgba(0,0,0,0.8)'; ctx.font=`${h>20?'bold ':''}${Math.min(11,h/2)}px monospace`; ctx.textAlign='center';
            ctx.fillText(s.name.slice(0,14),padX+barW/2,y+h/2+4);
            ctx.textAlign='left';
        }
        ctx.fillStyle='#5a3e10'; ctx.font='9px monospace';
        ctx.fillText(`0x${(baseAddr-Math.floor(y/drawH*0x8000)).toString(16).toUpperCase().padStart(4,'0')}`,5,y+h/2+4);
        ctx.fillText(`${s.size}KB`,padX+barW+12,y+h/2+4);
    }
}

// ========================= BANKER'S ALGORITHM =========================
let bankerAlloc=[], bankerMax=[], bankerAvail=[];
function renderBankerMatrices(p,r) {
    let c=document.getElementById("bankerMatricesPanel"); if(!c) return;
    c.innerHTML=`<div style="margin-bottom:8px"><strong>Available:</strong> <input id="bankerAvailInput" value="${Array(r).fill(2).join(',')}" class="retro-input" style="width:140px"></div>`;
    let at=`<table class="retro-table"><caption style="font-weight:bold;text-align:left;margin-bottom:4px">Allocation</caption><tr><th>P\\R</th>${Array.from({length:r},(_,i)=>`<th>R${i}</th>`).join('')}</tr>`;
    let mt=`<table class="retro-table"><caption style="font-weight:bold;text-align:left;margin-bottom:4px">Maximum</caption><tr><th>P\\R</th>${Array.from({length:r},(_,i)=>`<th>R${i}</th>`).join('')}</tr>`;
    for(let i=0;i<p;i++){
        at+=`<tr><td><strong>P${i}</strong></td>${Array.from({length:r},(_,j)=>`<td><input id="bA_${i}_${j}" type="number" value="${bankerAlloc[i]?.[j]||0}" min="0"></td>`).join('')}</tr>`;
        mt+=`<tr><td><strong>P${i}</strong></td>${Array.from({length:r},(_,j)=>`<td><input id="bM_${i}_${j}" type="number" value="${bankerMax[i]?.[j]||Math.floor(Math.random()*4)+1}" min="0"></td>`).join('')}</tr>`;
    }
    c.innerHTML+=`<div style="display:flex;gap:16px;flex-wrap:wrap;">${at}</div><div>${mt}</div></div>`;
    if(bankerAvail.length) document.getElementById("bankerAvailInput").value=bankerAvail.join(",");
}
function getBankerData(){
    let p=parseInt(document.getElementById("bankerProcCount").value);
    let r=parseInt(document.getElementById("bankerResCount").value);
    let alloc=Array.from({length:p},(_,i)=>Array.from({length:r},(_,j)=>parseInt(document.getElementById(`bA_${i}_${j}`)?.value)||0));
    let max=Array.from({length:p},(_,i)=>Array.from({length:r},(_,j)=>parseInt(document.getElementById(`bM_${i}_${j}`)?.value)||0));
    let avail=document.getElementById("bankerAvailInput").value.split(",").map(v=>parseInt(v.trim())||0);
    let need=alloc.map((row,i)=>row.map((v,j)=>max[i][j]-v));
    return {alloc,max,avail,need,p,r};
}
function bankerSafetyCheck() {
    let {alloc,avail,need,p,r}=getBankerData();
    let work=[...avail], finish=Array(p).fill(false), seq=[], changed=true;
    let steps=[];
    while(changed){
        changed=false;
        for(let i=0;i<p;i++){
            if(!finish[i]&&need[i].every((n,j)=>n<=work[j])){
                steps.push(`✔ P${i} can run (Need≤Work). Work: [${work.map((w,j)=>w+alloc[i][j]).join(',')}]`);
                for(let j=0;j<r;j++) work[j]+=alloc[i][j];
                finish[i]=true; seq.push(i); changed=true;
            }
        }
    }
    let safe=finish.every(f=>f);
    document.getElementById("bankerResult").innerHTML=safe?`✅ SAFE SEQUENCE: P${seq.join(" → P")}`:"❌ UNSAFE STATE — Deadlock risk!";
    drawBankerGraph(alloc,need,p);
    document.getElementById("bankerStepPanel").style.display='block';
    document.getElementById("bankerStepPanel").innerHTML=steps.join('<br>')||'No steps (unsafe immediately)';
}
function drawBankerGraph(alloc,need,p){
    const canvas=document.getElementById("bankerGraphCanvas"); if(!canvas) return;
    canvas.width=canvas.offsetWidth||400; canvas.height=180;
    canvas.style.height='180px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#e8e0c0'; ctx.fillRect(0,0,canvas.width,canvas.height);
    let r=alloc[0].length;
    let cellW=(canvas.width-60)/(r*2+1), cellH=Math.min(30,(canvas.height-50)/p);
    ctx.fillStyle='#3a2810'; ctx.font='bold 10px monospace';
    ctx.fillText('ALLOC',10,20); ctx.fillText('NEED',10+(r+1)*cellW,20);
    for(let i=0;i<p;i++){
        ctx.fillStyle='#5a3e20'; ctx.font='9px monospace';
        ctx.fillText(`P${i}`,2,40+i*cellH+cellH/2);
        for(let j=0;j<r;j++){
            let v=alloc[i][j]; let nv=need[i][j];
            ctx.fillStyle=`rgba(80,${120+v*20},40,${0.4+v*0.15})`;
            ctx.fillRect(10+j*cellW,30+i*cellH,cellW-2,cellH-2);
            ctx.fillStyle='#fff'; ctx.font='9px monospace'; ctx.textAlign='center';
            ctx.fillText(v,10+j*cellW+cellW/2,30+i*cellH+cellH/2+4);
            ctx.fillStyle=`rgba(${120+nv*20},80,40,${0.4+nv*0.1})`;
            ctx.fillRect(10+(r+1+j)*cellW,30+i*cellH,cellW-2,cellH-2);
            ctx.fillText(nv,10+(r+1+j)*cellW+cellW/2,30+i*cellH+cellH/2+4);
            ctx.textAlign='left';
        }
    }
}
function simulateBankerRequest(){
    let {alloc,max,avail,need,p,r}=getBankerData();
    let idx=prompt(`Process index (0–${p-1}):`); if(idx===null) return;
    let reqStr=prompt(`Request vector (${r} numbers, comma-sep):`); if(!reqStr) return;
    let reqVec=reqStr.split(",").map(v=>parseInt(v.trim())||0);
    let i=parseInt(idx);
    if(reqVec.some((v,j)=>v>need[i][j])){document.getElementById("bankerResult").innerHTML="❌ Request > Need (max exceeded)!";return;}
    if(reqVec.some((v,j)=>v>avail[j])){document.getElementById("bankerResult").innerHTML="❌ Request > Available — must wait.";return;}
    let nA=avail.map((v,j)=>v-reqVec[j]);
    let nAlloc=alloc.map((row,ii)=>ii===i?row.map((v,j)=>v+reqVec[j]):[...row]);
    let nNeed=nAlloc.map((row,ii)=>row.map((v,j)=>max[ii][j]-v));
    let work=[...nA],finish=Array(p).fill(false),changed=true;
    while(changed){changed=false;for(let k=0;k<p;k++){if(!finish[k]&&nNeed[k].every((n,j)=>n<=work[j])){for(let j=0;j<r;j++)work[j]+=nAlloc[k][j];finish[k]=true;changed=true;}}}
    document.getElementById("bankerResult").innerHTML=finish.every(f=>f)?"✅ Request GRANTED — system remains safe.":"⚠️ Request DENIED — would cause unsafe state.";
}
function randomBanker(){
    let p=parseInt(document.getElementById("bankerProcCount").value);
    let r=parseInt(document.getElementById("bankerResCount").value);
    bankerMax=Array.from({length:p},()=>Array.from({length:r},()=>Math.floor(Math.random()*6)+1));
    bankerAlloc=Array.from({length:p},(_,i)=>bankerMax[i].map(m=>Math.floor(Math.random()*(m+1))));
    bankerAvail=Array.from({length:r},()=>Math.floor(Math.random()*4)+1);
    renderBankerMatrices(p,r);
}

// ========================= DEADLOCK DETECTION =========================
let detectAlloc=[], detectReq=[], detectAvail=[];
function renderDetectionMatrices(p,r){
    let c=document.getElementById("detectionMatricesPanel"); if(!c) return;
    c.innerHTML=`<div style="margin-bottom:8px"><strong>Available:</strong> <input id="detectAvailInput" value="${Array(r).fill(0).join(',')}" class="retro-input" style="width:100px"></div>`;
    let at=`<table class="retro-table"><caption>Allocation</caption><tr><th>P</th>${Array.from({length:r},(_,i)=>`<th>R${i}</th>`).join('')}</tr>`;
    let rt=`<table class="retro-table"><caption>Request</caption><tr><th>P</th>${Array.from({length:r},(_,i)=>`<th>R${i}</th>`).join('')}</tr>`;
    for(let i=0;i<p;i++){
        at+=`<tr><td>P${i}</td>${Array.from({length:r},(_,j)=>`<td><input id="dA_${i}_${j}" type="number" value="${detectAlloc[i]?.[j]||0}" min="0"></td>`).join('')}</tr>`;
        rt+=`<tr><td>P${i}</td>${Array.from({length:r},(_,j)=>`<td><input id="dR_${i}_${j}" type="number" value="${detectReq[i]?.[j]||0}" min="0"></td>`).join('')}</tr>`;
    }
    c.innerHTML+=`<div style="display:flex;gap:12px;flex-wrap:wrap;">${at}</div><div>${rt}</div>`;
}
function runDeadlockDetection(){
    let p=parseInt(document.getElementById("detectProcCount").value);
    let r=parseInt(document.getElementById("detectResCount").value);
    let alloc=Array.from({length:p},(_,i)=>Array.from({length:r},(_,j)=>parseInt(document.getElementById(`dA_${i}_${j}`)?.value)||0));
    let req=Array.from({length:p},(_,i)=>Array.from({length:r},(_,j)=>parseInt(document.getElementById(`dR_${i}_${j}`)?.value)||0));
    let avail=document.getElementById("detectAvailInput").value.split(",").map(v=>parseInt(v.trim())||0);
    let work=[...avail],finish=Array(p).fill(false),changed=true;
    while(changed){changed=false;for(let i=0;i<p;i++){if(!finish[i]&&req[i].every((v,j)=>v<=work[j])){for(let j=0;j<r;j++)work[j]+=alloc[i][j];finish[i]=true;changed=true;}}}
    let deadlocked=finish.map((f,i)=>!f?i:null).filter(v=>v!==null);
    document.getElementById("detectionResult").innerHTML=deadlocked.length===0?"✅ NO DEADLOCK — System is safe.":`⚠️ DEADLOCK! Processes: P${deadlocked.join(", P")}<br>🔧 Suggest: Preempt resources from P${deadlocked[0]} or kill process.`;
    drawEnhancedWaitForGraph(alloc,req,avail,p,r);
}
function drawEnhancedWaitForGraph(alloc,req,avail,p,r){
    const canvas=document.getElementById("waitForGraphCanvas"); if(!canvas) return;
    canvas.width=canvas.offsetWidth||400; canvas.height=260;
    canvas.style.height='260px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f5f0e0'; ctx.fillRect(0,0,canvas.width,canvas.height);

    let cx=canvas.width/2, cy=canvas.height/2-10, rad=Math.min(cx,cy)*0.65;
    let nodes=Array.from({length:p},(_,i)=>{
        let ang=(i*2*Math.PI/p)-Math.PI/2;
        return {id:i,x:cx+rad*Math.cos(ang),y:cy+rad*Math.sin(ang)};
    });

    let edges=[];
    for(let i=0;i<p;i++) for(let j=0;j<r;j++) if(req[i][j]>0) for(let k=0;k<p;k++) if(k!==i&&alloc[k][j]>0) if(!edges.find(e=>e.from===i&&e.to===k)) edges.push({from:i,to:k});

    let adj=Array.from({length:p},()=>[]); for(let e of edges) adj[e.from].push(e.to);
    let vis=Array(p).fill(false),rec=Array(p).fill(false),cycle=false;
    function dfs(v){if(rec[v])return true;if(vis[v])return false;vis[v]=rec[v]=true;for(let n of adj[v])if(dfs(n))return true;rec[v]=false;return false;}
    for(let i=0;i<p;i++) if(dfs(i)){cycle=true;break;}

    for(let e of edges){
        let fn=nodes[e.from],tn=nodes[e.to];
        let isInCycle=cycle;
        ctx.strokeStyle=isInCycle?'#c02020':'#4a7030';
        ctx.lineWidth=isInCycle?2.5:1.5;
        let mx=(fn.x+tn.x)/2, my=(fn.y+tn.y)/2;
        let dx=tn.x-fn.x,dy=tn.y-fn.y;
        let cx2=mx-dy*0.2,cy2=my+dx*0.2;
        ctx.beginPath(); ctx.moveTo(fn.x,fn.y); ctx.quadraticCurveTo(cx2,cy2,tn.x,tn.y); ctx.stroke();
        let ang=Math.atan2(tn.y-cy2,tn.x-cx2);
        let ax=tn.x-16*Math.cos(ang),ay=tn.y-16*Math.sin(ang);
        ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax-7*Math.sin(ang),ay+7*Math.cos(ang));ctx.lineTo(ax+7*Math.sin(ang),ay-7*Math.cos(ang));ctx.closePath();ctx.fillStyle=isInCycle?'#c02020':'#4a7030';ctx.fill();
    }
    for(let node of nodes){
        ctx.beginPath(); ctx.arc(node.x,node.y,20,0,2*Math.PI);
        ctx.fillStyle='#e8d890'; ctx.fill(); ctx.strokeStyle='#6a4a10'; ctx.lineWidth=2; ctx.stroke();
        ctx.fillStyle='#1a0a08'; ctx.font='bold 13px monospace'; ctx.textAlign='center';
        ctx.fillText(`P${node.id}`,node.x,node.y+5); ctx.textAlign='left';
    }
    ctx.fillStyle=cycle?'#c02020':'#206040'; ctx.font='bold 12px monospace';
    ctx.fillText(cycle?'⚠️ CYCLE DETECTED — DEADLOCK!':'✅ No cycle — No deadlock',8,18);
}
function randomDetect(){
    let p=parseInt(document.getElementById("detectProcCount").value);
    let r=parseInt(document.getElementById("detectResCount").value);
    detectAlloc=Array.from({length:p},()=>Array.from({length:r},()=>Math.floor(Math.random()*3)));
    detectReq=Array.from({length:p},()=>Array.from({length:r},()=>Math.floor(Math.random()*2)));
    detectAvail=Array.from({length:r},()=>Math.floor(Math.random()*3));
    renderDetectionMatrices(p,r);
    setTimeout(()=>{
        for(let i=0;i<p;i++) for(let j=0;j<r;j++){
            let dA=document.getElementById(`dA_${i}_${j}`); if(dA) dA.value=detectAlloc[i][j];
            let dR=document.getElementById(`dR_${i}_${j}`); if(dR) dR.value=detectReq[i][j];
        }
        document.getElementById('detectAvailInput').value=detectAvail.join(',');
    },50);
}

// ========================= COMPARE ALL ========================= 
function compareAllCPU(){
    let algos=["fcfs","sjf_np","srtf","priority_np","priority_p","rr","hrrn","ljf_np","mlfq","edf"];
    let labels=["FCFS","SJF","SRTF","Pri-NP","Pri-P","RR","HRRN","LJF","MLFQ","EDF"];
    let procList=processes.map(p=>({...p}));
    let wts=[],tats=[],tps=[];
    for(let algo of algos){
        let {procs}=computeSchedulingBasic(procList,algo,parseInt(document.getElementById("timeQuantum").value)||3);
        let n=procs.length;
        let maxT=Math.max(...procs.map(p=>p.finishTime),1);
        wts.push(+(procs.reduce((s,p)=>s+p.waitingTime,0)/n).toFixed(2));
        tats.push(+(procs.reduce((s,p)=>s+p.turnaround,0)/n).toFixed(2));
        tps.push(+(n/maxT).toFixed(3));
    }
    const chartOpts=(lbl,data,color)=>({type:'bar',data:{labels,datasets:[{label:lbl,data,backgroundColor:PROC_COLORS.map(c=>c+'aa'),borderColor:PROC_COLORS,borderWidth:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{ticks:{font:{family:'monospace',size:9}}}}}});
    ['comparisonChartWT','comparisonChartTAT','comparisonChartTP'].forEach(id=>{
        const c=document.getElementById(id); if(!c) return;
        if(c._chart) c._chart.destroy();
    });
    const cWT=document.getElementById('comparisonChartWT'); if(cWT){cWT._chart=new Chart(cWT.getContext('2d'),chartOpts('Avg Wait',wts,'#f97316'));}
    const cTAT=document.getElementById('comparisonChartTAT'); if(cTAT){cTAT._chart=new Chart(cTAT.getContext('2d'),chartOpts('Avg TAT',tats,'#3b82f6'));}
    const cTP=document.getElementById('comparisonChartTP'); if(cTP){cTP._chart=new Chart(cTP.getContext('2d'),chartOpts('Throughput',tps,'#22c55e'));}

    let tableDiv=document.getElementById('compareTable');
    tableDiv.style.display='block';
    tableDiv.innerHTML=`<table class="retro-table"><thead><tr><th>ALGORITHM</th><th>AVG WAIT</th><th>AVG TAT</th><th>THROUGHPUT</th><th>RANK (WT)</th></tr></thead><tbody>
    ${algos.map((_,i)=>{let rank=wts.slice().sort((a,b)=>a-b).indexOf(wts[i])+1; return `<tr><td><strong>${labels[i]}</strong></td><td>${wts[i]}</td><td>${tats[i]}</td><td>${tps[i]}</td><td style="color:${rank<=2?'#206030':'#603010'}">${rank===1?'🥇':rank===2?'🥈':rank===3?'🥉':rank}</td></tr>`}).join('')}
    </tbody></table>`;
}

// ========================= PRODUCER-CONSUMER =========================
let pcSimInterval=null, pcBuffer=[], pcBufferSize=5, pcProdCount=2, pcConCount=2, pcLog=[];
function pcStart(){
    pcStop();
    pcBufferSize=parseInt(document.getElementById('pcBufferSize').value)||5;
    pcProdCount=parseInt(document.getElementById('pcProducers').value)||2;
    pcConCount=parseInt(document.getElementById('pcConsumers').value)||2;
    pcBuffer=[]; pcLog=[];
    let ticks=0;
    pcSimInterval=setInterval(()=>{
        ticks++;
        for(let i=0;i<pcProdCount;i++){
            if(pcBuffer.length<pcBufferSize&&Math.random()>0.4){
                let item=Math.floor(Math.random()*100);
                pcBuffer.push({val:item,prod:i,color:PROC_COLORS[i]});
                pcLog.unshift(`t${ticks}: 🏭 P${i} produced ${item}`);
            }
        }
        for(let i=0;i<pcConCount;i++){
            if(pcBuffer.length>0&&Math.random()>0.4){
                let item=pcBuffer.shift();
                pcLog.unshift(`t${ticks}: 🛒 C${i} consumed ${item.val}`);
            }
        }
        if(pcLog.length>30) pcLog=pcLog.slice(0,30);
        drawProdCons();
        document.getElementById('pcLog').innerHTML=pcLog.join('<br>');
    },500);
}
function pcStop(){if(pcSimInterval){clearInterval(pcSimInterval);pcSimInterval=null;}}
function pcReset(){pcStop();pcBuffer=[];pcLog=[];drawProdCons();document.getElementById('pcLog').innerHTML='—';}
function drawProdCons(){
    const canvas=document.getElementById('prodConsCanvas'); if(!canvas) return;
    canvas.width=canvas.offsetWidth||700; canvas.height=300;
    canvas.style.height='300px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#1a1810'; ctx.fillRect(0,0,canvas.width,canvas.height);

    let bSize=pcBufferSize||5, bW=Math.min(60,canvas.width/(bSize+4));
    let bH=60, bX=(canvas.width-bW*bSize)/2, bY=120;

    ctx.strokeStyle='#ffcc44'; ctx.lineWidth=2;
    ctx.strokeRect(bX-4,bY-4,bW*bSize+8,bH+8);
    ctx.fillStyle='#5a4820'; ctx.font='bold 11px monospace'; ctx.textAlign='center';
    ctx.fillText(`BUFFER (${pcBuffer.length}/${bSize})`,canvas.width/2,bY-12); ctx.textAlign='left';

    for(let i=0;i<bSize;i++){
        let x=bX+i*bW, item=pcBuffer[i];
        ctx.fillStyle=item?item.color+'44':'rgba(255,255,255,0.05)';
        ctx.fillRect(x+1,bY,bW-2,bH);
        ctx.strokeStyle=item?item.color:'rgba(255,255,255,0.1)'; ctx.lineWidth=1; ctx.strokeRect(x+1,bY,bW-2,bH);
        if(item){ctx.fillStyle='#fff'; ctx.font='bold 12px monospace'; ctx.textAlign='center'; ctx.fillText(item.val,x+bW/2,bY+bH/2+5); ctx.textAlign='left';}
    }

    for(let i=0;i<pcProdCount;i++){
        let x=30+i*90, y=40;
        ctx.fillStyle=PROC_COLORS[i]+'aa'; ctx.fillRect(x,y,70,40);
        ctx.fillStyle='#fff'; ctx.font='bold 10px monospace'; ctx.textAlign='center';
        ctx.fillText(`PROD ${i}`,x+35,y+15); ctx.fillText('🏭',x+35,y+32); ctx.textAlign='left';
        ctx.strokeStyle=PROC_COLORS[i]; ctx.lineWidth=1.5; ctx.setLineDash([4,2]);
        ctx.beginPath(); ctx.moveTo(x+35,y+40); ctx.lineTo(bX+i*(bW*bSize/pcProdCount)+bW/2,bY); ctx.stroke(); ctx.setLineDash([]);
    }
    for(let i=0;i<pcConCount;i++){
        let x=30+i*90, y=220;
        ctx.fillStyle=PROC_COLORS[i+4]+'aa'; ctx.fillRect(x,y,70,40);
        ctx.fillStyle='#fff'; ctx.font='bold 10px monospace'; ctx.textAlign='center';
        ctx.fillText(`CONS ${i}`,x+35,y+15); ctx.fillText('🛒',x+35,y+32); ctx.textAlign='left';
        ctx.strokeStyle=PROC_COLORS[i+4]; ctx.lineWidth=1.5; ctx.setLineDash([4,2]);
        ctx.beginPath(); ctx.moveTo(bX+i*(bW*bSize/pcConCount)+bW/2,bY+bH); ctx.lineTo(x+35,y); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.fillStyle='#80ffcc'; ctx.font='10px monospace';
    ctx.fillText(`mutex: ${pcBuffer.length<pcBufferSize?'1':'0'}  empty: ${bSize-pcBuffer.length}  full: ${pcBuffer.length}`,10,canvas.height-10);
}

// ========================= DINING PHILOSOPHERS =========================
let philCount=5, philState=[], philInterval=null, philStrategy='resource_hierarchy', philLog=[];
function philStart(){
    philStop();
    philCount=parseInt(document.getElementById('philCount').value)||5;
    philStrategy=document.getElementById('philStrategy').value;
    philState=Array.from({length:philCount},()=>({state:'thinking',eatCount:0,hunger:0}));
    philLog=[];
    philInterval=setInterval(()=>philTick(),800);
}
function philStop(){if(philInterval){clearInterval(philInterval);philInterval=null;}}
function philTick(){
    let n=philCount, forks=Array(n).fill(true);
    philState.forEach((p,i)=>{if(p.state==='eating'){forks[i]=false;forks[(i+1)%n]=false;}});
    philState.forEach((p,i)=>{
        if(p.state==='eating'){p.hunger=0;if(Math.random()>0.5){p.state='thinking';philLog.unshift(`P${i} finished eating (${p.eatCount}x)`);}}
        else if(p.state==='hungry'){
            p.hunger++;
            let leftFork=i, rightFork=(i+1)%n;
            let canEat;
            if(philStrategy==='resource_hierarchy') canEat=i<n-1?(forks[leftFork]&&forks[rightFork]):(forks[rightFork]&&forks[leftFork]);
            else canEat=forks[leftFork]&&forks[rightFork];
            if(canEat){p.state='eating';p.eatCount++;philLog.unshift(`P${i} starts eating`);}
            if(p.hunger>5) philLog.unshift(`⚠️ P${i} STARVING!`);
        }
        else{if(Math.random()>0.6){p.state='hungry';philLog.unshift(`P${i} is hungry`);}}
    });
    if(philLog.length>20) philLog=philLog.slice(0,20);
    drawPhilosophers();
    document.getElementById('philLog').innerHTML=philLog.join('<br>');
}
function drawPhilosophers(){
    const canvas=document.getElementById('philosophersCanvas'); if(!canvas) return;
    canvas.width=canvas.offsetWidth||700; canvas.height=360;
    canvas.style.height='360px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#1a1810'; ctx.fillRect(0,0,canvas.width,canvas.height);
    let cx=canvas.width/2, cy=canvas.height/2, tableR=80, philR=110;
    ctx.beginPath(); ctx.arc(cx,cy,tableR,0,2*Math.PI);
    ctx.fillStyle='#3a2810'; ctx.fill(); ctx.strokeStyle='#7a5a20'; ctx.lineWidth=3; ctx.stroke();
    ctx.fillStyle='#c0a060'; ctx.font='bold 11px monospace'; ctx.textAlign='center'; ctx.fillText('TABLE',cx,cy+5); ctx.textAlign='left';

    let n=philCount;
    for(let i=0;i<n;i++){
        let ang=(i+0.5)*2*Math.PI/n-Math.PI/2;
        let fx=cx+95*Math.cos(ang), fy=cy+95*Math.sin(ang);
        let eating1=philState[i]?.state==='eating', eating2=philState[(i-1+n)%n]?.state==='eating';
        ctx.strokeStyle=(eating1||eating2)?'#ff6020':'#7a7060'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.moveTo(fx-8*Math.sin(ang),fy+8*Math.cos(ang)); ctx.lineTo(fx+8*Math.sin(ang),fy-8*Math.cos(ang)); ctx.stroke();
        ctx.fillStyle='#c0a060'; ctx.font='8px monospace'; ctx.textAlign='center'; ctx.fillText(`F${i}`,fx,fy-12); ctx.textAlign='left';
    }

    for(let i=0;i<n;i++){
        let ang=i*2*Math.PI/n-Math.PI/2;
        let px=cx+philR*Math.cos(ang), py=cy+philR*Math.sin(ang);
        let p=philState[i];
        let color=p.state==='eating'?'#20a040':p.state==='hungry'?'#e05020':'#6080c0';
        ctx.beginPath(); ctx.arc(px,py,22,0,2*Math.PI);
        ctx.fillStyle=color+'88'; ctx.fill(); ctx.strokeStyle=color; ctx.lineWidth=2; ctx.stroke();
        ctx.fillStyle='#fff'; ctx.font='10px monospace'; ctx.textAlign='center';
        ctx.fillText(p.state==='eating'?'🍝':p.state==='hungry'?'😤':'🤔',px,py+4);
        ctx.fillStyle=color; ctx.font='bold 9px monospace';
        ctx.fillText(`P${i}`,px,py-26); ctx.textAlign='left';
        if(p.hunger>3){ctx.fillStyle='#ff4040';ctx.font='9px monospace';ctx.textAlign='center';ctx.fillText('STARV!',px,py+26);ctx.textAlign='left';}
    }
}

// ========================= READERS-WRITERS =========================
let rwState={readers:0,writer:false,waiting:[]},rwInterval=null,rwReaderCount=3,rwWriterCount=2;
function rwStart(){
    rwStop();
    rwReaderCount=parseInt(document.getElementById('rwReaders').value)||3;
    rwWriterCount=parseInt(document.getElementById('rwWriters').value)||2;
    rwState={readers:0,writer:false,waiting:[],readLog:0,writeLog:0};
    let log=[];
    rwInterval=setInterval(()=>{
        let actors=[...Array.from({length:rwReaderCount},(_,i)=>({type:'R',id:i})),...Array.from({length:rwWriterCount},(_,i)=>({type:'W',id:i}))];
        let actor=actors[Math.floor(Math.random()*actors.length)];
        if(actor.type==='R'){
            if(!rwState.writer){rwState.readers++;log.unshift(`📖 Reader${actor.id} reading (${rwState.readers} total)`);setTimeout(()=>{rwState.readers=Math.max(0,rwState.readers-1);},1200);}
            else log.unshift(`⏳ Reader${actor.id} waiting (writer active)`);
        } else {
            if(!rwState.writer&&rwState.readers===0){rwState.writer=true;rwState.writeLog++;log.unshift(`✏️ Writer${actor.id} WRITING`);setTimeout(()=>{rwState.writer=false;},1500);}
            else log.unshift(`⏳ Writer${actor.id} waiting`);
        }
        if(log.length>20) log=log.slice(0,20);
        drawReadersWriters();
        document.getElementById('rwLog').innerHTML=log.join('<br>');
    },600);
}
function rwStop(){if(rwInterval){clearInterval(rwInterval);rwInterval=null;}}
function drawReadersWriters(){
    const canvas=document.getElementById('readersWritersCanvas'); if(!canvas) return;
    canvas.width=canvas.offsetWidth||700; canvas.height=300;
    canvas.style.height='300px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#1a1810'; ctx.fillRect(0,0,canvas.width,canvas.height);
    let rx=canvas.width/2-60, ry=110, rw=120, rh=60;
    ctx.fillStyle=rwState.writer?'#c04020aa':rwState.readers>0?'#2090a0aa':'#3a3020aa';
    ctx.fillRect(rx,ry,rw,rh);
    ctx.strokeStyle=rwState.writer?'#ff6040':rwState.readers>0?'#40e0ff':'#c0a040'; ctx.lineWidth=3; ctx.strokeRect(rx,ry,rw,rh);
    ctx.fillStyle='#fff'; ctx.font='bold 12px monospace'; ctx.textAlign='center';
    ctx.fillText('SHARED DB',rx+rw/2,ry+28);
    ctx.fillText(rwState.writer?'[WRITING]':rwState.readers>0?`[${rwState.readers} READING]`:'[FREE]',rx+rw/2,ry+48); ctx.textAlign='left';
    for(let i=0;i<rwReaderCount;i++){let x=20+i*80,y=20;ctx.fillStyle='#2080a0aa';ctx.fillRect(x,y,60,35);ctx.fillStyle='#fff';ctx.font='9px monospace';ctx.textAlign='center';ctx.fillText(`Reader${i}`,x+30,y+14);ctx.fillText('📖',x+30,y+28);ctx.textAlign='left';ctx.strokeStyle='#40c0ff';ctx.lineWidth=1;ctx.setLineDash([3,2]);ctx.beginPath();ctx.moveTo(x+30,y+35);ctx.lineTo(rx+rw/2,ry);ctx.stroke();ctx.setLineDash([]);}
    for(let i=0;i<rwWriterCount;i++){let x=20+i*90,y=230;ctx.fillStyle='#a04020aa';ctx.fillRect(x,y,60,35);ctx.fillStyle='#fff';ctx.font='9px monospace';ctx.textAlign='center';ctx.fillText(`Writer${i}`,x+30,y+14);ctx.fillText('✏️',x+30,y+28);ctx.textAlign='left';ctx.strokeStyle='#ff8040';ctx.lineWidth=1;ctx.setLineDash([3,2]);ctx.beginPath();ctx.moveTo(x+30,y);ctx.lineTo(rx+rw/2,ry+rh);ctx.stroke();ctx.setLineDash([]);}
    ctx.fillStyle='#80ffcc'; ctx.font='10px monospace';
    ctx.fillText(`mutex: ${rwState.writer?'0':'1'}  rw_mutex: ${rwState.writer||rwState.readers>0?'0':'1'}  readers: ${rwState.readers}`,10,canvas.height-10);
}

// ========================= SEMAPHORE =========================
let semState={value:2,threads:[],queue:[]}, semInterval=null, semLog=[];
function semStart(){
    let initVal=parseInt(document.getElementById('semInitVal').value)||2;
    let threadCount=parseInt(document.getElementById('semThreads').value)||4;
    semState={value:initVal,maxVal:initVal,threads:Array.from({length:threadCount},(_,i)=>({id:i,state:'idle',waitTicks:0})),queue:[]};
    semLog=[]; drawSemaphore();
    if(!semInterval) semInterval=setInterval(semTick,700);
}
function semStop(){if(semInterval){clearInterval(semInterval);semInterval=null;}}
function semReset(){semStop();semLog=[];drawSemaphore();document.getElementById('semLog').innerHTML='—';}
function semTick(){
    let s=semState;
    for(let t of s.threads){
        if(t.state==='idle'&&Math.random()>0.5){
            if(s.value>0){s.value--;t.state='critical';semLog.unshift(`🟢 T${t.id} acquired (sem=${s.value})`);}
            else{t.state='waiting';s.queue.push(t.id);semLog.unshift(`🔴 T${t.id} blocked (sem=0)`);}
        } else if(t.state==='critical'&&Math.random()>0.5){
            t.state='idle'; let next=s.queue.shift();
            if(next!==undefined){s.threads[next].state='critical';semLog.unshift(`🟡 T${next} unblocked`);}
            else {s.value++;semLog.unshift(`⬆️ T${t.id} released (sem=${s.value})`);}
        } else if(t.state==='waiting') t.waitTicks++;
    }
    if(semLog.length>20) semLog=semLog.slice(0,20);
    drawSemaphore();
    document.getElementById('semLog').innerHTML=semLog.join('<br>');
}
function semStep(){semTick();}
function drawSemaphore(){
    const canvas=document.getElementById('semaphoreCanvas'); if(!canvas) return;
    canvas.width=canvas.offsetWidth||700; canvas.height=300;
    canvas.style.height='300px';
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#1a1810'; ctx.fillRect(0,0,canvas.width,canvas.height);

    if(!semState.threads) return;
    let s=semState;
    let sx=canvas.width/2-50, sy=110, sw=100, sh=60;
    ctx.fillStyle=s.value>0?'#1a4020aa':'#400a0aaa';
    ctx.fillRect(sx,sy,sw,sh); ctx.strokeStyle=s.value>0?'#40ff80':'#ff4040'; ctx.lineWidth=3; ctx.strokeRect(sx,sy,sw,sh);
    ctx.fillStyle='#fff'; ctx.font='bold 13px monospace'; ctx.textAlign='center';
    ctx.fillText('SEM',sx+sw/2,sy+22); ctx.fillText(`${s.value}/${s.maxVal||2}`,sx+sw/2,sy+44); ctx.textAlign='left';

    for(let t of s.threads){
        let i=t.id, col=t.state==='critical'?'#20c040':t.state==='waiting'?'#e03020':'#6080c0';
        let x=20+i*80+(i>3?-i*80+20:0), y=t.state==='critical'?30:t.state==='waiting'?220:30+(i%2)*170;
        if(i>3) continue;
        ctx.fillStyle=col+'aa'; ctx.fillRect(x,y,60,35);
        ctx.fillStyle='#fff'; ctx.font='bold 10px monospace'; ctx.textAlign='center';
        ctx.fillText(`T${t.id}`,x+30,y+14); ctx.fillText(t.state==='critical'?'🟢':t.state==='waiting'?'🔴':'⚪',x+30,y+28); ctx.textAlign='left';
        if(t.waitTicks>3){ctx.fillStyle='#ff8080';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText(`w${t.waitTicks}`,x+30,y+42);ctx.textAlign='left';}
    }
    ctx.fillStyle='#80ffcc'; ctx.font='10px monospace';
    ctx.fillText(`Queue: [${s.queue.map(i=>'T'+i).join(',')||'empty'}]  Sem: ${s.value}`,10,canvas.height-10);
}

// ========================= EXPORT/IMPORT =========================
function exportSession(){
    let sess={processes, diskRequests:document.getElementById("diskRequests").value, refString:document.getElementById("refString").value, exported:new Date().toISOString()};
    let blob=new Blob([JSON.stringify(sess,null,2)],{type:'application/json'});
    let a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='os_session.json'; a.click();
}
function importSession(file){
    let reader=new FileReader();
    reader.onload=e=>{
        let d=JSON.parse(e.target.result);
        if(d.processes) processes=d.processes;
        if(d.diskRequests) document.getElementById("diskRequests").value=d.diskRequests;
        if(d.refString) document.getElementById("refString").value=d.refString;
        renderProcessTable(); runScheduling(); runDiskSimulation(); runPaging();
    };
    reader.readAsText(file);
}

// ========================= INIT =========================
window.addEventListener("DOMContentLoaded", () => {
    renderProcessTable();
    ganttCanvas=document.getElementById("ganttCanvas");
    playPauseBtn=document.getElementById("playPauseBtn");
    timelineSlider=document.getElementById("timelineSlider");

    document.getElementById("runSchedulingBtn").addEventListener("click", runScheduling);
    document.getElementById("addProcessBtn").addEventListener("click", ()=>{
        processes.push({pid:`P${processes.length+1}`,arrival:0,burst:Math.floor(Math.random()*6)+2,priority:Math.floor(Math.random()*5),deadline:Math.floor(Math.random()*10)+8,color:PROC_COLORS[processes.length%PROC_COLORS.length]});
        renderProcessTable();
    });
    document.getElementById("randomProcessBtn").addEventListener("click", ()=>{
        processes=[];
        let n=Math.floor(Math.random()*4)+4;
        for(let i=0;i<n;i++) processes.push({pid:`P${i+1}`,arrival:Math.floor(Math.random()*6),burst:Math.floor(Math.random()*8)+1,priority:Math.floor(Math.random()*5),deadline:Math.floor(Math.random()*12)+8,color:PROC_COLORS[i%PROC_COLORS.length]});
        renderProcessTable(); runScheduling();
    });
    document.getElementById("clearProcessBtn").addEventListener("click", ()=>{processes=[];renderProcessTable();});
    document.getElementById("algoSelect").addEventListener("change", e=>{
        document.getElementById("quantumGroup").style.display=e.target.value==='rr'||e.target.value==='mlfq'?'flex':'none';
        document.getElementById("deadlineGroup").style.display=e.target.value==='edf'?'flex':'none';
    });

    playPauseBtn.addEventListener("click", ()=>{if(isPlaying)stopAnimation();else startAnimation();});
    document.getElementById("stepBackBtn").addEventListener("click", ()=>{if(!currentTimeline.length)return;stopAnimation();if(currentAnimIndex>0){currentAnimIndex--;drawGanttSegment(currentAnimIndex,currentTimeline,ganttCanvas);if(currentReadyQueueSnapshots[currentAnimIndex])updateReadyQueueAndState(currentReadyQueueSnapshots[currentAnimIndex]);if(timelineSlider)timelineSlider.value=currentAnimIndex;}});
    document.getElementById("stepForwardBtn").addEventListener("click", ()=>{if(!currentTimeline.length)return;stopAnimation();if(currentAnimIndex<currentTimeline.length-1){currentAnimIndex++;drawGanttSegment(currentAnimIndex,currentTimeline,ganttCanvas);if(currentReadyQueueSnapshots[currentAnimIndex])updateReadyQueueAndState(currentReadyQueueSnapshots[currentAnimIndex]);if(timelineSlider)timelineSlider.value=currentAnimIndex;}});
    document.getElementById("resetAnimBtn").addEventListener("click", ()=>{if(currentTimeline.length)resetAnimation(currentTimeline,currentReadyQueueSnapshots);});
    timelineSlider.addEventListener("input", e=>{if(!currentTimeline.length)return;stopAnimation();let v=parseInt(e.target.value);currentAnimIndex=v;drawGanttSegment(v,currentTimeline,ganttCanvas);if(currentReadyQueueSnapshots[v])updateReadyQueueAndState(currentReadyQueueSnapshots[v]);});
    document.getElementById("speedRange").addEventListener("change", e=>{animationSpeed=parseInt(e.target.value);if(isPlaying){stopAnimation();startAnimation();}});

    document.getElementById("runDiskBtn").addEventListener("click", runDiskSimulation);
    document.getElementById("randomDiskBtn").addEventListener("click", ()=>{let r=Array.from({length:10},()=>Math.floor(Math.random()*200));document.getElementById("diskRequests").value=r.join(',');runDiskSimulation();});
    document.getElementById("compareAllDiskBtn").addEventListener("click", compareAllDisk);

    document.getElementById("runPagingBtn").addEventListener("click", runPaging);
    document.getElementById("randomRefBtn").addEventListener("click", ()=>{let r=Array.from({length:15},()=>Math.floor(Math.random()*8));document.getElementById("refString").value=r.join(',');runPaging();});
    document.getElementById("comparePageAlgosBtn").addEventListener("click", comparePageAlgorithms);

    document.getElementById("initSegBtn").addEventListener("click", initSegmentation);
    document.getElementById("addSegmentBtn").addEventListener("click", ()=>{addSegment();renderSegTable();});
    document.getElementById("compactMemBtn").addEventListener("click", ()=>{compactMemory();renderSegTable();});
    document.getElementById("randomSegBtn").addEventListener("click", ()=>{randomFillSeg();renderSegTable();});

    document.getElementById("drawVirtualMapBtn").addEventListener("click", drawVirtualMap);
    document.getElementById("virtualProcSelect").addEventListener("change", drawVirtualMap);

    document.getElementById("initBankerMatrix").addEventListener("click", ()=>{let p=parseInt(document.getElementById("bankerProcCount").value);let r=parseInt(document.getElementById("bankerResCount").value);bankerAlloc=Array(p).fill().map(()=>Array(r).fill(0));bankerMax=Array(p).fill().map(()=>Array(r).fill(2));bankerAvail=Array(r).fill(2);renderBankerMatrices(p,r);});
    document.getElementById("randomBankerBtn").addEventListener("click", randomBanker);
    document.getElementById("checkSafeBtn").addEventListener("click", bankerSafetyCheck);
    document.getElementById("bankerRequestBtn").addEventListener("click", simulateBankerRequest);
    document.getElementById("stepByStepBtn").addEventListener("click", ()=>{bankerSafetyCheck();document.getElementById('bankerStepPanel').style.display='block';});
    document.getElementById("initDetectionMatrices").addEventListener("click", ()=>{let p=parseInt(document.getElementById("detectProcCount").value);let r=parseInt(document.getElementById("detectResCount").value);detectAlloc=Array(p).fill().map(()=>Array(r).fill(0));detectReq=Array(p).fill().map(()=>Array(r).fill(0));detectAvail=Array(r).fill(0);renderDetectionMatrices(p,r);});
    document.getElementById("randomDetectBtn").addEventListener("click", randomDetect);
    document.getElementById("runDetectionBtn").addEventListener("click", runDeadlockDetection);
    document.getElementById("resolveDeadlockBtn").addEventListener("click", ()=>{document.getElementById("detectionResult").innerHTML+='<br>🔧 Resolution: Preempt resources from highest-priority deadlocked process, or terminate and restart P0.';});

    document.getElementById("compareAllBtn").addEventListener("click", compareAllCPU);
    document.getElementById("exportSessionBtn").addEventListener("click", exportSession);
    document.getElementById("importBtn").addEventListener("click", ()=>document.getElementById("importFileInput").click());
    document.getElementById("importFileInput").addEventListener("change", e=>{if(e.target.files[0])importSession(e.target.files[0]);});
    document.getElementById("saveGanttPNGBtn").addEventListener("click", ()=>{if(!ganttCanvas)return;let a=document.createElement('a');a.download='gantt.png';a.href=ganttCanvas.toDataURL();a.click();});
    document.getElementById("saveReportBtn").addEventListener("click", ()=>{ if(!currentScheduleProcs.length){alert("Run scheduling first!");return;} let txt=`OS VISUALIZER REPORT\n${'='.repeat(40)}\nAlgorithm: ${document.getElementById("algoSelect").value.toUpperCase()}\nProcesses:\n${currentScheduleProcs.map(p=>`  ${p.pid}: WT=${p.waitingTime.toFixed(2)}, TAT=${p.turnaround.toFixed(2)}, RT=${p.responseTime.toFixed(2)}`).join('\n')}\n\nTimeline:\n${currentTimeline.map(s=>`  ${s.pid}: [${s.start}–${s.end}]`).join('\n')}`; let blob=new Blob([txt],{type:'text/plain'});let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='os_report.txt';a.click();});

    document.getElementById("pcStartBtn").addEventListener("click", pcStart);
    document.getElementById("pcStopBtn").addEventListener("click", pcStop);
    document.getElementById("pcResetBtn").addEventListener("click", pcReset);
    document.getElementById("rwStartBtn").addEventListener("click", rwStart);
    document.getElementById("rwStopBtn").addEventListener("click", rwStop);
    document.getElementById("philStartBtn").addEventListener("click", philStart);
    document.getElementById("philStopBtn").addEventListener("click", philStop);
    document.getElementById("semStartBtn").addEventListener("click", semStart);
    document.getElementById("semStepBtn").addEventListener("click", semStep);
    document.getElementById("semResetBtn").addEventListener("click", semReset);

    document.getElementById("initBankerMatrix").click();
    document.getElementById("initDetectionMatrices").click();
    initSegmentation();
    runScheduling();
    runDiskSimulation();
    runPaging();
    drawVirtualMap();
    drawProdCons();
    drawSemaphore();
});