// Dua Toggle
(function(){
  var btn = document.getElementById('duaToggle');
  var content = document.getElementById('duaContent');
  if(!btn || !content) return;
  btn.addEventListener('click', function(){
    var expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    content.style.display = expanded ? 'none' : 'block';
  });
})();

// TOC Smooth Scroll
document.querySelectorAll('.toc-item').forEach(function(link){
  link.addEventListener('click', function(e){
    e.preventDefault();
    var target = document.querySelector(this.getAttribute('href'));
    if(target){
      target.scrollIntoView({behavior:'smooth', block:'start'});
    }
  });
});

// Solution Toggle for Q-sections
function toggleSolution(btn){
  var solution = btn.nextElementSibling;
  if(!solution) return;
  var isVisible = solution.style.display === 'block';
  solution.style.display = isVisible ? 'none' : 'block';
  var arrow = btn.querySelector('.q-arrow');
  if(arrow) arrow.style.transform = isVisible ? '' : 'rotate(180deg)';
  btn.innerHTML = isVisible ? 'عرض الحل الكامل <span class="q-arrow">▼</span>' : 'إخفاء الحل <span class="q-arrow" style="transform:rotate(180deg)">▼</span>';
}

// Eye Protection Toggle
(function(){
  var KEY='eyeProtection', root=document.documentElement, btn=document.getElementById('eyeToggle');
  if(!btn) return;
  var st=btn.querySelector('.eye-st');
  function render(on){ btn.setAttribute('aria-pressed', on?'true':'false'); st.textContent = on?'ON':'OFF'; }
  render(root.getAttribute('data-eye')==='on');
  btn.addEventListener('click', function(){
    var on = root.getAttribute('data-eye') !== 'on';
    if(on){ root.setAttribute('data-eye','on'); } else { root.removeAttribute('data-eye'); }
    render(on);
    try{ localStorage.setItem(KEY, on?'on':'off'); }catch(e){}
  });
})();

// ===== INTERACTIVE STUDY TASKS, PROGRESS TRACKING & DHIKR NOTIFICATIONS =====
(function(){
  var STORAGE_KEY = 'ch1StudyTasks';
  var DHIKR_LIST = [
    'سبحان الله.',
    'الحمد لله.',
    'الله أكبر.',
    'لا إله إلا الله.',
    'سبحان الله والحمد لله ولا إله إلا الله والله أكبر.',
    'صلّي على محمد.'
  ];
  var SPECIAL_DHIKR = 'صلّي على محمد.';

  var checkboxes = Array.prototype.slice.call(document.querySelectorAll('.task-cb[data-task-id]'));
  if(!checkboxes.length) return;

  var taskIds = [];
  var taskControls = {};
  checkboxes.forEach(function(cb){
    var id = cb.getAttribute('data-task-id');
    if(!taskControls[id]){
      taskIds.push(id);
      taskControls[id] = [];
    }
    taskControls[id].push(cb);
  });

  var state = {};
  try{
    var raw = localStorage.getItem(STORAGE_KEY);
    if(raw){
      var parsed = JSON.parse(raw);
      if(parsed && typeof parsed === 'object'){
        taskIds.forEach(function(id){ state[id] = !!parsed[id]; });
      }
    }
  }catch(e){}

  function saveState(){
    try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }catch(e){}
  }

  var elCompleted = document.getElementById('progCompleted');
  var elTotal = document.getElementById('progTotal');
  var elRemaining = document.getElementById('progRemaining');
  var elPercent = document.getElementById('progPercent');
  var elFill = document.getElementById('progBarFill');
  var elTrack = document.getElementById('progTrack');

  function getStats(){
    var total = taskIds.length;
    var completed = 0;
    for(var i=0; i<total; i++){
      if(state[taskIds[i]]) completed++;
    }
    var remaining = total - completed;
    var pct = total > 0 ? ((completed / total) * 100) : 0;
    return { total: total, completed: completed, remaining: remaining, pct: pct };
  }

  function syncTaskDOM(id){
    var done = !!state[id];
    var list = taskControls[id] || [];
    for(var i=0; i<list.length; i++){
      var cb = list[i];
      cb.checked = done;
      var endLabel = cb.closest ? cb.closest('.task-end-label') : null;
      if(endLabel){
        if(done){ endLabel.classList.add('is-completed'); } else { endLabel.classList.remove('is-completed'); }
        var txt = endLabel.querySelector('.task-end-text');
        if(txt){ txt.textContent = done ? 'Completed' : 'Mark as Completed'; }
      }
    }
    var sec = document.querySelector('section[data-task="' + id + '"]');
    if(sec){
      if(done){ sec.classList.add('is-done'); } else { sec.classList.remove('is-done'); }
    }
  }

  function renderProgress(){
    var s = getStats();
    var pctStr = s.pct.toFixed(1) + '%';
    if(elCompleted) elCompleted.textContent = String(s.completed);
    if(elTotal) elTotal.textContent = String(s.total);
    if(elRemaining) elRemaining.textContent = String(s.remaining);
    if(elPercent) elPercent.textContent = pctStr;
    if(elFill) elFill.style.width = pctStr;
    if(elTrack) elTrack.setAttribute('aria-valuenow', s.pct.toFixed(1));
    return s;
  }

  // Play exact user-provided audio recording for "صلّي على محمد"
  function playSalatRecording(){
    var audio = document.getElementById('salatAudio');
    if(!audio) return;
    try{
      audio.pause();
      audio.currentTime = 0;
      var p = audio.play();
      if(p && typeof p.catch === 'function'){
        p.catch(function(){});
      }
    }catch(e){}
  }

  var elToast = document.getElementById('dhikrToast');
  var elDhikrText = document.getElementById('dhikrText');
  var elDhikrRem = document.getElementById('dhikrRem');
  var elAudioBtn = document.getElementById('dhikrAudioBtn');
  var lastDhikrIdx = -1;
  var toastTimer = null;

  if(elAudioBtn){
    elAudioBtn.addEventListener('click', playSalatRecording);
  }

  function showDhikrNotification(stats){
    var idx;
    do{
      idx = Math.floor(Math.random() * DHIKR_LIST.length);
    }while(DHIKR_LIST.length > 1 && idx === lastDhikrIdx);
    lastDhikrIdx = idx;

    var phrase = DHIKR_LIST[idx];
    var isSalat = (phrase === SPECIAL_DHIKR);
    var doneCount = stats && typeof stats.completed === 'number' ? stats.completed : 0;
    var remCount = stats && typeof stats.remaining === 'number' ? stats.remaining : 0;
    if(elDhikrText) elDhikrText.textContent = phrase;
    if(elDhikrRem) elDhikrRem.textContent = 'Completed: ' + doneCount + (doneCount === 1 ? ' Task' : ' Tasks') + ' · Remaining: ' + remCount;
    if(elAudioBtn) elAudioBtn.hidden = !isSalat;
    if(elToast){
      elToast.classList.add('is-visible');
      elToast.setAttribute('aria-hidden', 'false');
      if(toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function(){
        elToast.classList.remove('is-visible');
        elToast.setAttribute('aria-hidden', 'true');
        if(elAudioBtn) elAudioBtn.hidden = true;
      }, 2000);
    }

    if(isSalat){
      playSalatRecording();
    }
  }

  taskIds.forEach(syncTaskDOM);
  renderProgress();

  checkboxes.forEach(function(cb){
    cb.addEventListener('change', function(){
      var id = cb.getAttribute('data-task-id');
      var wasDone = !!state[id];
      var nowDone = !!cb.checked;
      state[id] = nowDone;
      syncTaskDOM(id);
      saveState();
      var stats = renderProgress();
      if(!wasDone && nowDone){
        showDhikrNotification(stats);
      }
    });
  });
})();

// ===== SOLUTION SHOW / HIDE (self-test mode) =====
(function(){
  var SHOW_TEXT = 'إظهار الحل', HIDE_TEXT = 'إخفاء الحل';
  document.querySelectorAll('.solution-toggle').forEach(function(btn){
    var panels = (btn.getAttribute('aria-controls') || '').split(' ').map(function(id){
      return document.getElementById(id);
    }).filter(Boolean);
    var label = btn.querySelector('.st-text');
    if(!panels.length || !label) return;
    var timer;
    btn.addEventListener('click', function(){
      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      clearTimeout(timer);
      if(isOpen){
        panels.forEach(function(p){ p.classList.remove('is-open', 'is-settled'); });
        btn.setAttribute('aria-expanded', 'false');
        label.textContent = SHOW_TEXT;
      } else {
        panels.forEach(function(p){ p.classList.add('is-open'); });
        btn.setAttribute('aria-expanded', 'true');
        label.textContent = HIDE_TEXT;
        timer = setTimeout(function(){
          panels.forEach(function(p){ p.classList.add('is-settled'); });
        }, 450);
      }
    });
  });
})();
