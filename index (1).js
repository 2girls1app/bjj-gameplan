const libraryItems = [
  // Takedowns (Red)
  { id: 'move-t1', category: 'takedown', title: 'Single Leg Takedown', img: 'assets/single_leg.png', description: 'Grabbing one of the opponent\'s legs and taking them down to the ground.' },
  { id: 'move-t2', category: 'takedown', title: 'Double Leg Takedown', img: 'assets/double_leg.png', description: 'A more aggressive approach of capturing both legs to bring the opponent down.' },
  { id: 'move-t3', category: 'takedown', title: 'Body Lock Takedown', img: 'assets/body_lock.png', description: 'Using a body lock to control the opponent and execute a takedown.' },
  { id: 'move-t4', category: 'takedown', title: 'Osoto Gari', img: 'assets/osoto_gari.png', description: 'A judo-inspired technique where you sweep the opponent\'s leg while pushing them backward.' },
  // Defense (Yellow)
  { id: 'move-d1', category: 'defense', title: 'Shrimping', img: 'assets/shrimping.png', description: 'A method for creating space and escaping from an opponent’s control.' },
  { id: 'move-d2', category: 'defense', title: 'Guard Recovery', img: 'assets/guard_recovery.png', description: 'Techniques to regain a guard position when an opponent passes.' },
  { id: 'move-d3', category: 'defense', title: 'Frame', img: 'assets/frame.png', description: 'Using your arms and body to create space and prevent opponents from advancing.' },
  { id: 'move-d4', category: 'defense', title: 'Stand Up from Guard', img: 'assets/standup.png', description: 'Getting back to a standing position from the guard.' },
  // Offense (Green)
  { id: 'move-o1', category: 'offense', title: 'Triangle Choke', img: 'assets/triangle.png', description: 'A choke that uses your legs to form a triangle around an opponent\'s neck and one arm.' },
  { id: 'move-o2', category: 'offense', title: 'Armbar', img: 'assets/armbar.png', description: 'A submission that applies pressure to an opponent’s arm.' },
  { id: 'move-o3', category: 'offense', title: 'Kimura', img: 'assets/kimura.png', description: 'A shoulder lock that utilizes leverage against the opponent\'s arm.' },
  { id: 'move-o4', category: 'offense', title: 'Guillotine Choke', img: 'assets/guillotine.png', description: 'A choke that targets the opponent’s neck by wrapping your arms around it.' },
  // Chokes (Orange)
  { id: 'move-c1', category: 'choke', title: 'Rear Naked', img: 'assets/rnc.png', description: 'A choke applied from behind the opponent, using the arms to restrict airflow.' },
  { id: 'move-c2', category: 'choke', title: 'Inverted Triangle', img: 'assets/inverted_triangle.png', description: 'A more complex variation of the triangle choke applied from guard.' },
  { id: 'move-c3', category: 'choke', title: 'Anaconda Choke', img: 'assets/anaconda.png', description: 'A choke where you wrap your arm around the opponent\'s neck and squeeze.' },
  { id: 'move-c4', category: 'choke', title: 'Bow and Arrow Choke', img: 'assets/bow_and_arrow.png', description: 'A choke that utilizes the gi and your body positioning for leverage.' },
];

let boardNodesCount = 0;
let nodesArray = [];
let connections = []; // { fromNodeId, toNodeId, fromSide, toSide }

let draggedLibraryItem = null;

let isDraggingNode = false;
let draggedNode = null;
let nodeOffsetX = 0;
let nodeOffsetY = 0;

let isDrawingConnection = false;
let startConnector = null; // { nodeId, side, x, y }

// Init Library
function initLibrary() {
  // Clear containers
  document.getElementById('takedown-container').innerHTML = '';
  document.getElementById('defense-container').innerHTML = '';
  document.getElementById('offense-container').innerHTML = '';
  document.getElementById('choke-container').innerHTML = '';

  // Get base items
  const items = [...libraryItems];

  // Add custom items from current user if logged in
  const user = AuthManager.getCurrentUser();
  if (user && user.customMoves) {
    items.push(...user.customMoves);
  }

  items.forEach(item => {
    const el = document.createElement('div');
    el.className = 'widget-item';
    el.draggable = true;
    el.ondragstart = (e) => handleLibraryDragStart(e, item);
    el.onclick = () => playMoveVideo(item.videoUrl, item.title);

    // Add nice cursor if it has a video
    if (item.videoUrl) {
      el.style.cursor = 'pointer';
      el.title = 'Click to watch video';
    } else {
      el.style.cursor = 'grab';
    }

    const nickHtml = item.nickname ? `<div class="widget-nick">"${item.nickname}"</div>` : '';

    el.innerHTML = `
      <img src="${item.img}" class="widget-img" alt="${item.title}" draggable="false" />
      <div class="widget-info">
        ${nickHtml}
        <div class="widget-name">${item.title}</div>
        <div class="widget-cat">${item.category}</div>
      </div>
    `;

    document.getElementById(`${item.category}-container`).appendChild(el);
  });
}

// Drag & Drop
function handleLibraryDragStart(e, item) {
  draggedLibraryItem = item;
  e.dataTransfer.setData('text/plain', 'library-item');
}

function allowDrop(e) {
  e.preventDefault();
}

function handleBoardDrop(e) {
  e.preventDefault();

  if (draggedLibraryItem) {
    const board = document.getElementById('board');
    const rect = board.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    createBoardNode(draggedLibraryItem, x, y);
    draggedLibraryItem = null;
  }
}

function createBoardNode(item, x, y) {
  boardNodesCount++;
  const id = 'board-node-' + boardNodesCount;

  const el = document.createElement('div');
  el.className = `board-node node-${item.category}`;
  el.id = id;
  // Center the node under cursor
  const leftPos = x - 70;
  const topPos = y - 40;
  el.style.left = leftPos + 'px';
  el.style.top = topPos + 'px';

  const nickHtml = item.nickname ? `<div class="node-nick">"${item.nickname}"</div>` : '';

  el.innerHTML = `
    <div class="node-header">
      <img src="${item.img}" class="node-img" draggable="false" />
    </div>
    <div class="node-body">
      <div class="node-title">${item.title}</div>
      ${nickHtml}
      <div class="node-cat">${item.category}</div>
    </div>
    <div class="connector top" data-node="${id}" data-side="top"></div>
    <div class="connector right" data-node="${id}" data-side="right"></div>
    <div class="connector bottom" data-node="${id}" data-side="bottom"></div>
    <div class="connector left" data-node="${id}" data-side="left"></div>
  `;

  el.onmousedown = (e) => handleNodeMouseDown(e, el);

  // View media on double click
  el.ondblclick = () => {
    const nodeObj = nodesArray.find(n => n.id === id);
    if (nodeObj) {
      playMoveMedia(nodeObj.videoUrl, item.title, nodeObj.description, id);
    } else {
      playMoveMedia(item.videoUrl, item.title, item.description, id);
    }
  };

  document.getElementById('board').appendChild(el);

  nodesArray.push({
    id,
    el,
    x: leftPos,
    y: topPos,
    width: 140,
    height: el.offsetHeight || 135,
    description: item.description || '',
    videoUrl: item.videoUrl || null
  });

  // Attach event listeners for connectors
  const connectors = el.querySelectorAll('.connector');
  connectors.forEach(conn => {
    conn.onmousedown = handleConnectorMouseDown;
  });
}

// Node Dragging
function handleNodeMouseDown(e, el) {
  if (e.target.classList.contains('connector')) return; // handled separately

  isDraggingNode = true;
  draggedNode = nodesArray.find(n => n.id === el.id);

  const rect = el.getBoundingClientRect();
  nodeOffsetX = e.clientX - rect.left;
  nodeOffsetY = e.clientY - rect.top;

  // Bring to front
  nodesArray.forEach(n => n.el.classList.remove('selected'));
  el.classList.add('selected');
  el.style.zIndex = Math.max(...nodesArray.map(n => parseInt(n.el.style.zIndex || 2))) + 1;
}

window.onmousemove = (e) => {
  if (isDraggingNode && draggedNode) {
    const boardRect = document.getElementById('board').getBoundingClientRect();
    const x = e.clientX - boardRect.left - nodeOffsetX;
    const y = e.clientY - boardRect.top - nodeOffsetY;

    draggedNode.el.style.left = x + 'px';
    draggedNode.el.style.top = y + 'px';
    draggedNode.x = x;
    draggedNode.y = y;

    drawConnections();
  }

  if (isDrawingConnection && startConnector) {
    const boardRect = document.getElementById('board').getBoundingClientRect();
    const currentX = e.clientX - boardRect.left;
    const currentY = e.clientY - boardRect.top;

    drawActiveConnection(startConnector.x, startConnector.y, currentX, currentY);
  }
};

window.onmouseup = (e) => {
  if (isDraggingNode) {
    isDraggingNode = false;
    draggedNode = null;
  }

  if (isDrawingConnection) {
    isDrawingConnection = false;
    // Remove the temp actively drawing line
    const svg = document.getElementById('connection-layer');
    const tempLine = document.getElementById('temp-connection');
    if (tempLine) svg.removeChild(tempLine);

    // Check if released over another connector
    if (e.target.classList.contains('connector')) {
      const targetNodeId = e.target.dataset.node;
      const targetSide = e.target.dataset.side;

      if (targetNodeId !== startConnector.nodeId) {
        // Add connection
        connections.push({
          fromNodeId: startConnector.nodeId,
          toNodeId: targetNodeId,
          fromSide: startConnector.side,
          toSide: targetSide
        });
        drawConnections();
      }
    }
    startConnector = null;
  }
};

// Connections Magic
function handleConnectorMouseDown(e) {
  e.stopPropagation();
  isDrawingConnection = true;

  const boardRect = document.getElementById('board').getBoundingClientRect();
  const rect = e.target.getBoundingClientRect();

  startConnector = {
    nodeId: e.target.dataset.node,
    side: e.target.dataset.side,
    x: rect.left + rect.width / 2 - boardRect.left,
    y: rect.top + rect.height / 2 - boardRect.top,
  };
}

function getConnectorCoords(nodeId, side) {
  const node = nodesArray.find(n => n.id === nodeId);
  if (!node) return { x: 0, y: 0 };

  let x = node.x;
  let y = node.y;
  let w = 140;
  let h = node.el.offsetHeight || 135; // approx max height

  if (side === 'top') { x += w / 2; y += 0; }
  else if (side === 'bottom') { x += w / 2; y += h; }
  else if (side === 'left') { x += 0; y += h / 2; }
  else if (side === 'right') { x += w; y += h / 2; }

  return { x, y };
}

function createSVGPath(x1, y1, x2, y2) {
  // Simple bezier curve logic
  const p1x = x1;
  const p1y = y1;
  const p2x = x2;
  const p2y = y2;

  // Calculate control points based on relative position
  const dx = Math.abs(x2 - x1);
  const cx1 = x1 + (x2 > x1 ? dx / 2 : -dx / 2);
  const cy1 = y1;
  const cx2 = x2 - (x2 > x1 ? dx / 2 : -dx / 2);
  const cy2 = y2;

  return `M${p1x},${p1y} C${cx1},${cy1} ${cx2},${cy2} ${p2x},${p2y}`;
}

function drawActiveConnection(x1, y1, x2, y2) {
  const svg = document.getElementById('connection-layer');
  let tempPath = document.getElementById('temp-connection');

  if (!tempPath) {
    tempPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tempPath.id = 'temp-connection';
    tempPath.classList.add('connection-path');
    svg.appendChild(tempPath);
  }

  tempPath.setAttribute('d', createSVGPath(x1, y1, x2, y2));
}

function drawConnections() {
  const svg = document.getElementById('connection-layer');
  svg.innerHTML = ''; // clear all

  connections.forEach(conn => {
    const fromPos = getConnectorCoords(conn.fromNodeId, conn.fromSide);
    const toPos = getConnectorCoords(conn.toNodeId, conn.toSide);

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.classList.add('connection-path');

    // Customize arrow color somewhat based on from node maybe? Kept standard red for now.
    path.setAttribute('d', createSVGPath(fromPos.x, fromPos.y, toPos.x, toPos.y));
    svg.appendChild(path);
  });
}

// ===================================
// Auth & View Management
// ===================================

function switchView(viewId) {
  document.querySelectorAll('.view-panel').forEach(el => el.classList.remove('active'));
  document.getElementById(viewId).classList.add('active');
}

function handleLogin() {
  const userBox = document.getElementById('auth-username').value.trim();
  const passBox = document.getElementById('auth-password').value.trim();
  const rememberBox = document.getElementById('auth-remember').checked;
  const res = AuthManager.login(userBox, passBox, rememberBox);

  if (res.success) {
    document.getElementById('auth-error').innerText = '';
    loadDashboard();
  } else {
    document.getElementById('auth-error').innerText = res.error;
  }
}

function handleRegister() {
  const userBox = document.getElementById('auth-username').value.trim();
  const passBox = document.getElementById('auth-password').value.trim();
  const roleBox = document.getElementById('auth-role').value;

  if (!userBox || !passBox) {
    document.getElementById('auth-error').innerText = 'Please enter username and password';
    return;
  }

  const res = AuthManager.register(userBox, passBox, roleBox);
  if (res.success) {
    document.getElementById('auth-error').innerText = '';
    loadDashboard();
  } else {
    document.getElementById('auth-error').innerText = res.error;
  }
}

function logout() {
  AuthManager.logout();
  switchView('login-view');

  // Keep username if Remember Me is active, else clear it. Always clear password.
  const rememberedUser = localStorage.getItem('bjj_remember_me_user');
  if (rememberedUser) {
    document.getElementById('auth-username').value = rememberedUser;
    document.getElementById('auth-remember').checked = true;
  } else {
    document.getElementById('auth-username').value = '';
    document.getElementById('auth-remember').checked = false;
  }
  document.getElementById('auth-password').value = '';
}

function openForgotPasswordModal() {
  document.getElementById('forgot-password-modal').style.display = 'flex';
}

function closeForgotPasswordModal() {
  document.getElementById('forgot-password-modal').style.display = 'none';
  document.getElementById('reset-username').value = '';
  document.getElementById('reset-password').value = '';
}

function submitPasswordReset() {
  const userBox = document.getElementById('reset-username').value.trim();
  const passBox = document.getElementById('reset-password').value.trim();

  if (!userBox || !passBox) {
    alert("Please provide both your Username and a New Password.");
    return;
  }

  const res = AuthManager.overridePassword(userBox, passBox);
  if (res.success) {
    alert("Password reset successfully! You can now log in.");
    closeForgotPasswordModal();
  } else {
    alert(res.error);
  }
}

function loadDashboard() {
  const user = AuthManager.getCurrentUser();
  if (!user) {
    switchView('login-view');
    // Check for remember me
    const rememberedUser = localStorage.getItem('bjj_remember_me_user');
    if (rememberedUser) {
      document.getElementById('auth-username').value = rememberedUser;
      document.getElementById('auth-remember').checked = true;
    }
    return;
  }

  if (user.role === 'owner' || user.role === 'subcoach') {
    switchView('gym-dashboard-view');
    const gym = AuthManager.getGymDetails(user.gymId);
    if (gym) {
      document.getElementById('gym-name-input').value = gym.name;
      // Hide gym name update for subcoaches
      if (user.role === 'subcoach') {
        document.getElementById('gym-name-input').disabled = true;
        document.getElementById('gym-name-input').nextElementSibling.style.display = 'none';
      }

      document.getElementById('gym-invite-code').innerText = `Internal Gym ID: ${gym.id}`;

      const membersList = document.getElementById('gym-members-list');
      const subcoachList = document.getElementById('gym-subcoaches-list');
      membersList.innerHTML = '';
      if (subcoachList) subcoachList.innerHTML = '';

      const justMembers = gym.membersList.filter(m => m.role === 'member');
      const justSubcoaches = gym.membersList.filter(m => m.role === 'subcoach');

      if (justMembers.length === 0) {
        membersList.innerHTML = '<li style="color:var(--text-muted); font-size:12px;">No members added yet.</li>';
      } else {
        justMembers.forEach(m => {
          membersList.innerHTML += `<li><span style="font-weight:bold; color:var(--text-main);">${m.username}</span></li>`;
        });
      }

      if (subcoachList) {
        if (justSubcoaches.length === 0) {
          subcoachList.innerHTML = '<li style="color:var(--text-muted); font-size:12px;">No sub-coaches added yet.</li>';
        } else {
          justSubcoaches.forEach(m => {
            subcoachList.innerHTML += `<li><span style="font-weight:bold; color:var(--accent-red);">${m.username}</span></li>`;
          });
        }
      }
    }
    renderGamePlansList('gym-plans-list');
  } else {
    switchView('member-dashboard-view');
    document.getElementById('student-welcome').innerText = `Welcome, ${user.username}`;
    if (user.gymId) {
      const gym = AuthManager.getGymDetails(user.gymId);
      document.getElementById('student-gym-banner').innerText = gym ? gym.name : 'Independent Grappler';
    } else {
      document.getElementById('student-gym-banner').innerText = 'Independent Grappler';
    }
    renderGamePlansList('student-plans-list');
  }
}

function updateGymName() {
  const user = AuthManager.getCurrentUser();
  const newName = document.getElementById('gym-name-input').value.trim();
  if (newName) {
    AuthManager.updateGymName(user.gymId, newName);
  }
}

function addMember() {
  const user = AuthManager.getCurrentUser();
  const newMemberUser = document.getElementById('add-member-input').value.trim();
  const res = AuthManager.addMemberToGym(user.gymId, newMemberUser);
  if (res.success) {
    document.getElementById('add-member-input').value = '';
    loadDashboard(); // refresh list
  } else {
    alert(res.error);
  }
}

function addSubCoach() {
  const user = AuthManager.getCurrentUser();
  const newUser = document.getElementById('add-subcoach-user').value.trim();
  const newPass = document.getElementById('add-subcoach-pass').value.trim();

  if (!newUser || !newPass) {
    alert("Please provide both username and password.");
    return;
  }

  const res = AuthManager.createSubCoach(user.gymId, newUser, newPass);
  if (res.success) {
    document.getElementById('add-subcoach-user').value = '';
    document.getElementById('add-subcoach-pass').value = '';
    loadDashboard(); // refresh list
  } else {
    alert(res.error);
  }
}

function openGamePlanBoard() {
  switchView('app-view');

  // Populate save target dropdown if owner
  const user = AuthManager.getCurrentUser();
  const targetSelect = document.getElementById('plan-save-target');
  const targetLabel = document.getElementById('save-target-label');

  if (targetSelect && targetLabel) {
    if (user && (user.role === 'owner' || user.role === 'subcoach')) {
      targetSelect.style.display = 'block';
      targetLabel.style.display = 'block';
      targetSelect.innerHTML = `<option value="personal">My Personal Plans</option>
                                <option value="team">Entire Team (All Students)</option>`;

      const gym = AuthManager.getGymDetails(user.gymId);
      if (gym && gym.membersList && gym.membersList.length > 0) {
        gym.membersList.filter(m => m.role === 'member').forEach(m => {
          targetSelect.innerHTML += `<option value="student_${m.username}">Student: ${m.username}</option>`;
        });
      }
    } else {
      targetSelect.style.display = 'none';
      targetLabel.style.display = 'none';
    }
  }

  // Trigger resize to fix any SVG offset issues after un-hiding
  setTimeout(drawConnections, 10);
}
function closeGamePlanBoard() {
  loadDashboard();
}

function printGamePlanPDF() {
  const boardEl = document.getElementById('board');
  const svgEl = document.getElementById('connection-layer');

  if (!boardEl || nodesArray.length === 0) {
    alert("There are no moves on the board to print!");
    return;
  }

  const user = AuthManager.getCurrentUser();
  let gymName = 'Independent Grappler';
  let studentName = user ? user.username : 'Student';

  if (user && user.gymId) {
    const gym = AuthManager.getGymDetails(user.gymId);
    if (gym) gymName = gym.name;
  }

  const pdfFilename = `${gymName} - ${studentName}.pdf`;

  // Create a temporary title for the PDF content
  const titleHeader = document.createElement('div');
  titleHeader.id = 'temp-pdf-header';
  titleHeader.style.textAlign = 'center';
  titleHeader.style.marginBottom = '20px';
  titleHeader.innerHTML = `
    <h1 style="color: #000; margin: 0; font-family: 'Outfit', sans-serif;">${gymName}</h1>
    <h3 style="color: #666; margin: 5px 0; font-family: 'Inter', sans-serif;">Student: ${studentName}</h3>
  `;
  boardEl.prepend(titleHeader);

  // Calculate required dimensions based on absolute nodes
  const requiredWidth = Math.max(boardEl.scrollWidth, 1200);
  const requiredHeight = Math.max(boardEl.scrollHeight, 800);

  // Temporarily store original styles to restore after print
  const originalWidth = boardEl.style.width;
  const originalHeight = boardEl.style.height;
  const originalOverflow = boardEl.style.overflow;
  const originalBg = boardEl.style.backgroundColor;

  // Let the board expand to fit all content for the screenshot
  boardEl.style.width = requiredWidth + 'px';
  boardEl.style.height = requiredHeight + 'px';
  boardEl.style.overflow = 'visible';
  boardEl.style.backgroundColor = '#ffffff'; // Force solid white background

  // Explicitly size SVG for html2canvas to render it
  svgEl.setAttribute('width', requiredWidth);
  svgEl.setAttribute('height', requiredHeight);

  // html2canvas struggles with SVG animations; pause them
  const paths = document.querySelectorAll('.connection-path');
  paths.forEach(p => p.style.animation = 'none');

  const opt = {
    margin: 0.5,
    filename: pdfFilename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'landscape' }
  };

  // Generate PDF
  html2pdf().set(opt).from(boardEl).save().then(() => {
    // Restore original dimensional constraints and animations
    boardEl.style.width = originalWidth;
    boardEl.style.height = originalHeight;
    boardEl.style.overflow = originalOverflow;
    boardEl.style.backgroundColor = originalBg;

    svgEl.removeAttribute('width');
    svgEl.removeAttribute('height');

    paths.forEach(p => p.style.animation = '');
    boardEl.removeChild(titleHeader);
  });
}

// Ensure the connection layer stays sized
window.onresize = drawConnections;

window.onload = () => {
  initLibrary();

  // Check for auto-login
  const autoUser = AuthManager.checkAutoLogin();
  if (autoUser) {
    loadDashboard();
  } else {
    switchView('login-view');
    // Check for remember me username
    const rememberedUser = localStorage.getItem('bjj_remember_me_user');
    if (rememberedUser) {
      document.getElementById('auth-username').value = rememberedUser;
      document.getElementById('auth-remember').checked = true;
    }
  }
};

// ===================================
// Phase 3 Features (Modals & Custom Moves)
// ===================================

// ===================================
// Phase 3 Features (Modals & Custom Moves)
// ===================================

let currentlyViewingNodeId = null;

function playMoveVideo(videoUrl, moveTitle, description = "") {
  playMoveMedia(videoUrl, moveTitle, description);
}

function playMoveMedia(videoUrl, moveTitle, description = "", nodeId = null) {
  currentlyViewingNodeId = nodeId;
  const modal = document.getElementById('video-modal');
  const title = document.getElementById('video-modal-title');
  const videoContainer = document.getElementById('video-container');
  const descContainer = document.getElementById('description-container');
  const controls = document.getElementById('media-toggle-controls');
  const editBtn = document.getElementById('edit-from-media-btn');

  title.innerText = moveTitle;

  // Set description
  descContainer.innerText = description || "No description provided.";

  // Set video
  let embedHtml = "";
  if (videoUrl) {
    if (videoUrl.includes('youtube.com/watch') || videoUrl.includes('youtu.be/')) {
      let videoId = "";
      if (videoUrl.includes('youtu.be/')) {
        videoId = videoUrl.split('youtu.be/')[1].split('?')[0];
      } else {
        videoId = videoUrl.split('v=')[1].split('&')[0];
      }
      embedHtml = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    } else if (videoUrl.includes('instagram.com/')) {
      embedHtml = `<iframe src="${videoUrl}embed" width="100%" height="100%" frameborder="0" scrolling="no" allowtransparency="true"></iframe>
                   <div style="text-align:center; padding: 10px;"><a href="${videoUrl}" target="_blank" style="color:var(--accent-red);">Open on Instagram</a></div>`;
    } else if (videoUrl.includes('facebook.com/') || videoUrl.includes('fb.watch/')) {
      embedHtml = `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(videoUrl)}&show_text=0&width=560" width="100%" height="100%" style="border:none;overflow:hidden" scrolling="no" frameborder="0" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>`;
    } else {
      embedHtml = `<video src="${videoUrl}" controls autoplay style="width:100%; height:100%;"></video>`;
    }
  }

  videoContainer.innerHTML = embedHtml || '<div style="padding:40px; text-align:center; color:var(--text-muted);">No video available for this move.</div>';

  // Toggle visibility logic
  if (videoUrl && description) {
    controls.style.display = 'flex';
    showMedia('video');
  } else if (videoUrl) {
    controls.style.display = 'none';
    showMedia('video');
  } else {
    controls.style.display = 'none';
    showMedia('description');
  }

  // Show edit button only if we have a node ID
  if (nodeId) {
    editBtn.style.display = 'block';
    controls.style.display = 'flex'; // Ensure controls visible to show edit btn
  } else {
    editBtn.style.display = 'none';
  }

  modal.classList.add('active');
}

function editCurrentlyViewedMove() {
  if (!currentlyViewingNodeId) return;
  const nodeObj = nodesArray.find(n => n.id === currentlyViewingNodeId);
  if (!nodeObj) return;

  closeVideoModal();

  // We need to find the library item to pass to openEditMoveModal
  const title = nodeObj.el.querySelector('.node-title').innerText;
  const user = AuthManager.getCurrentUser();
  const libMatch = [...libraryItems, ...(user ? user.customMoves || [] : [])].find(m => m.title === title);

  openEditMoveModal(currentlyViewingNodeId, libMatch || {});
}

function showMedia(type) {
  const videoContainer = document.getElementById('video-container');
  const descContainer = document.getElementById('description-container');

  if (type === 'video') {
    videoContainer.style.display = 'block';
    descContainer.style.display = 'none';
  } else {
    videoContainer.style.display = 'none';
    descContainer.style.display = 'block';
  }
}

function closeVideoModal() {
  document.getElementById('video-modal').classList.remove('active');
  document.getElementById('video-container').innerHTML = ''; // stops audio
}

function openCreateMoveModal(category) {
  document.getElementById('custom-move-cat').value = category;
  document.getElementById('create-move-modal').classList.add('active');
}

function closeCreateMoveModal() {
  document.getElementById('create-move-modal').classList.remove('active');
  // Reset form
  document.getElementById('custom-move-name').value = '';
  document.getElementById('custom-move-nick').value = '';
  document.getElementById('custom-move-img').value = '';
  document.getElementById('custom-move-vid').value = '';
}

function saveCustomMove() {
  const user = AuthManager.getCurrentUser();
  if (!user) {
    alert("Please log in to create custom moves.");
    return;
  }

  const name = document.getElementById('custom-move-name').value.trim();
  const nick = document.getElementById('custom-move-nick').value.trim();
  const cat = document.getElementById('custom-move-cat').value;
  const vid = document.getElementById('custom-move-vid').value.trim();
  const fileInput = document.getElementById('custom-move-img');

  if (!name) {
    alert("Please enter a move name.");
    return;
  }

  const file = fileInput.files[0];
  if (file) {
    // Process image as Data URL so it saves to local storage
    const reader = new FileReader();
    reader.onload = function (e) {
      finalizeCustomMoveSave(user, name, nick, cat, vid, e.target.result);
    };
    reader.readAsDataURL(file);
  } else {
    // Determine default icon color based on category
    let defaultImg = 'assets/bjj_offense_green_1772731326526.png';
    if (cat === 'defense') defaultImg = 'assets/bjj_defense_yellow_1772731339436.png';
    if (cat === 'takedown') defaultImg = 'assets/bjj_takedown_red_1772731365630.png';
    if (cat === 'choke') defaultImg = 'assets/bjj_choke_orange_1772731382634.png';

    finalizeCustomMoveSave(user, name, nick, cat, vid, defaultImg);
  }
}

function finalizeCustomMoveSave(user, name, nick, cat, vid, imgData) {
  const desc = document.getElementById('custom-move-desc').value.trim();
  const newMove = {
    id: 'custom-' + Date.now(),
    title: name,
    nickname: nick,
    category: cat,
    videoUrl: vid,
    description: desc,
    img: imgData
  };

  const users = AuthManager.getUsers();
  const userIdx = users.findIndex(u => u.id === user.id);

  if (!users[userIdx].customMoves) users[userIdx].customMoves = [];
  users[userIdx].customMoves.push(newMove);

  localStorage.setItem('bjj_users', JSON.stringify(users));

  // Also update session
  user.customMoves = users[userIdx].customMoves;
  localStorage.setItem('bjj_current_user', JSON.stringify(user));

  closeCreateMoveModal();
  initLibrary(); // Refresh Sidebar with new widget!
}

function joinGym() {
  const user = AuthManager.getCurrentUser();
  const gymIdInput = document.getElementById('join-gym-input').value.trim();

  if (!gymIdInput) return;

  const gyms = AuthManager.getGyms();
  const targetGym = gyms.find(g => g.id === gymIdInput || g.ownerId === gymIdInput);

  if (targetGym) {
    const res = AuthManager.addMemberToGym(targetGym.id, user.username);
    if (res.success) {
      // Reassign user session to pick up new Gym ID
      const users = AuthManager.getUsers();
      localStorage.setItem('bjj_current_user', JSON.stringify(users.find(u => u.id === user.id)));

      document.getElementById('join-gym-input').value = '';
      loadDashboard();
      alert("Successfully joined " + targetGym.name);
    } else {
      alert("Error joining gym: " + res.error);
    }
  } else {
    alert("Could not find a Coach or Gym with that ID.");
  }
}

// ===================================
// Phase 4 Features (Saving Game Plans)
// ===================================

function saveGamePlan() {
  const user = AuthManager.getCurrentUser();
  if (!user) {
    alert("Please log in to save game plans.");
    return;
  }

  const titleInput = document.getElementById('plan-save-title').value.trim();
  if (!titleInput) {
    alert("Please enter a Title for this Game Plan.");
    return;
  }

  const targetSelect = document.getElementById('plan-save-target');
  let targetType = 'personal';
  let targetStudent = null;

  if ((user.role === 'owner' || user.role === 'subcoach') && targetSelect && targetSelect.style.display !== 'none') {
    targetType = targetSelect.value;
    if (targetType.startsWith('student_')) {
      targetStudent = targetType.replace('student_', '');
    }
  }

  // Serialize board state
  const planData = {
    id: 'plan-' + Date.now(),
    title: titleInput,
    date: new Date().toLocaleDateString(),
    isTeamPlan: targetType === 'team',
    nodes: nodesArray.map(n => ({
      id: n.id,
      item: {
        title: n.el.querySelector('.node-title').innerText,
        category: n.el.querySelector('.node-cat').innerText.toLowerCase(),
        nickname: n.el.querySelector('.node-nick') ? n.el.querySelector('.node-nick').innerText.replace(/"/g, '') : '',
        img: n.el.querySelector('.node-img').src,
        videoUrl: n.videoUrl || null,
        description: n.description || ''
      },
      x: n.x,
      y: n.y
    })),
    connections: [...connections]
  };

  const users = AuthManager.getUsers();

  if (targetStudent) {
    // Save directly to student
    const studentIdx = users.findIndex(u => u.username === targetStudent);
    if (studentIdx !== -1) {
      if (!users[studentIdx].gameplans) users[studentIdx].gameplans = [];
      users[studentIdx].gameplans.push(planData);
      localStorage.setItem('bjj_users', JSON.stringify(users));
      alert(`Game Plan "${titleInput}" saved successfully for student: ${targetStudent}!`);
    } else {
      alert("Could not find student account.");
      return;
    }
  } else {
    // Save to coach (personal or team)
    const userIdx = users.findIndex(u => u.id === user.id);
    if (!users[userIdx].gameplans) users[userIdx].gameplans = [];
    users[userIdx].gameplans.push(planData);

    localStorage.setItem('bjj_users', JSON.stringify(users));

    // Update session if it's the current user's profile
    user.gameplans = users[userIdx].gameplans;
    localStorage.setItem('bjj_current_user', JSON.stringify(user));

    if (targetType === 'team') {
      alert(`Team Game Plan "${titleInput}" saved successfully for all students!`);
    } else {
      alert(`Game Plan "${titleInput}" saved successfully!`);
    }
  }

  document.getElementById('plan-save-title').value = '';

  // Clear Game Plan Board
  document.getElementById('board').querySelectorAll('.board-node').forEach(n => n.remove());
  nodesArray = [];
  connections = [];
  drawConnections();

  // Force a re-render of the background dashboard lists so when they exit, it's there
  if (user.role === 'owner' || user.role === 'subcoach') {
    renderGamePlansList('gym-plans-list');
  } else {
    renderGamePlansList('student-plans-list');
  }
}

function renderGamePlansList(listId) {
  const user = AuthManager.getCurrentUser();
  const listEl = document.getElementById(listId);
  if (!listEl) return;

  listEl.innerHTML = '';

  // Force pull from storage in case session is stale
  const freshUser = AuthManager.getUsers().find(u => u.id === user.id);

  let allPlans = [];
  if (freshUser && freshUser.gameplans) {
    allPlans = [...freshUser.gameplans];
  }

  // If student, pull Team plans from the gym owner
  if (freshUser && freshUser.gymId && freshUser.role === 'member') {
    const gym = AuthManager.getGymDetails(freshUser.gymId);
    if (gym) {
      const owner = AuthManager.getUsers().find(u => u.id === gym.ownerId);
      if (owner && owner.gameplans) {
        const teamPlans = owner.gameplans.filter(p => p.isTeamPlan);
        teamPlans.forEach(tp => tp._isTeamVisible = true);
        allPlans = [...allPlans, ...teamPlans];
      }
    }
  }

  if (allPlans.length === 0) {
    listEl.innerHTML = '<li style="color:var(--text-muted); font-size:12px;">No plans saved yet.</li>';
    return;
  }

  allPlans.forEach(plan => {
    const badge = plan.isTeamPlan || plan._isTeamVisible ? `<span style="background:var(--primary-color); color:#fff; padding:2px 4px; border-radius:4px; font-size:9px; margin-left:6px; vertical-align:middle;">TEAM</span>` : '';

    const li = document.createElement('li');
    li.style.display = 'flex';
    li.style.justifyContent = 'space-between';
    li.style.alignItems = 'center';
    li.style.width = '100%';
    li.style.borderBottom = '1px solid var(--border-color)';
    li.style.padding = '12px';

    li.innerHTML = `
      <div>
        <div style="font-weight:bold; color:var(--text-main); font-size:14px; display:flex; align-items:center;">
           ${plan.title} ${badge}
        </div>
        <div style="font-size:11px; color:var(--text-muted);">${plan.nodes.length} nodes | ${plan.date}</div>
      </div>
      <button class="btn btn-secondary" style="margin:0; width:auto; padding:4px 12px; font-size:12px;" onclick="loadGamePlan('${plan.id}')">Load</button>
    `;
    listEl.appendChild(li);
  });
}

function loadGamePlan(planId) {
  const user = AuthManager.getCurrentUser();
  if (!user) return;

  const freshUser = AuthManager.getUsers().find(u => u.id === user.id);

  let allPlans = [];
  if (freshUser && freshUser.gameplans) {
    allPlans = [...freshUser.gameplans];
  }

  // If student, pull Team plans from the gym owner
  if (freshUser && freshUser.gymId && freshUser.role === 'member') {
    const gym = AuthManager.getGymDetails(freshUser.gymId);
    if (gym) {
      const owner = AuthManager.getUsers().find(u => u.id === gym.ownerId);
      if (owner && owner.gameplans) {
        const teamPlans = owner.gameplans.filter(p => p.isTeamPlan);
        allPlans = [...allPlans, ...teamPlans];
      }
    }
  }

  const plan = allPlans.find(p => p.id === planId);
  if (!plan) return;

  // Clear current board
  document.getElementById('board').querySelectorAll('.board-node').forEach(n => n.remove());
  nodesArray = [];
  connections = [];
  boardNodesCount = 0;

  // Reconstruct nodes
  plan.nodes.forEach(nData => {
    // Increment global count so IDs don't collide if they save again
    const oldIdNum = parseInt(nData.id.split('board-node-')[1]);
    if (oldIdNum > boardNodesCount) boardNodesCount = oldIdNum;

    // We override createBoardNode ID logic since we need precise ID matching for connections
    const el = document.createElement('div');
    el.className = `board-node node-${nData.item.category}`;
    el.id = nData.id;
    el.style.left = nData.x + 'px';
    el.style.top = nData.y + 'px';

    const nickHtml = nData.item.nickname ? `<div class="node-nick">"${nData.item.nickname}"</div>` : '';

    el.innerHTML = `
      <div class="node-header">
        <img src="${nData.item.img}" class="node-img" draggable="false" />
      </div>
      <div class="node-body">
        <div class="node-title">${nData.item.title}</div>
        ${nickHtml}
        <div class="node-cat">${nData.item.category}</div>
      </div>
      <div class="connector top" data-node="${nData.id}" data-side="top"></div>
      <div class="connector right" data-node="${nData.id}" data-side="right"></div>
      <div class="connector bottom" data-node="${nData.id}" data-side="bottom"></div>
      <div class="connector left" data-node="${nData.id}" data-side="left"></div>
    `;

    el.onmousedown = (e) => handleNodeMouseDown(e, el);

    // Make reconstructed nodes editable too
    el.ondblclick = () => {
      const nodeObj = nodesArray.find(no => no.id === nData.id);
      if (nodeObj) {
        playMoveMedia(nodeObj.videoUrl, nData.item.title, nodeObj.description, nData.id);
      } else {
        playMoveMedia(nData.item.videoUrl, nData.item.title, nData.item.description, nData.id);
      }
    };

    document.getElementById('board').appendChild(el);

    nodesArray.push({
      id: nData.id,
      el,
      x: nData.x,
      y: nData.y,
      width: 140,
      height: 135, // Fixed height assumption
      videoUrl: nData.item.videoUrl || null,
      description: nData.item.description || ''
    });

    // Reattach listeners
    const connectors = el.querySelectorAll('.connector');
    connectors.forEach(conn => {
      conn.onmousedown = handleConnectorMouseDown;
    });
  });

  // Reconstruct connections
  connections = [...plan.connections];

  openGamePlanBoard();
}

function openEditMoveModal(nodeId, itemData) {
  const nodeObj = nodesArray.find(n => n.id === nodeId);
  document.getElementById('edit-move-id').value = nodeId;

  // Use instance data if available (from board), else use library data
  const currentVideo = (nodeObj && nodeObj.videoUrl !== undefined) ? nodeObj.videoUrl : itemData.videoUrl;
  const currentDesc = (nodeObj && nodeObj.description !== undefined) ? nodeObj.description : itemData.description;
  const currentNick = (nodeObj && nodeObj.nickname !== undefined) ? nodeObj.nickname : (itemData.nickname || '');

  document.getElementById('edit-move-vid').value = currentVideo || '';
  document.getElementById('edit-move-desc').value = currentDesc || '';
  document.getElementById('edit-move-nick').value = currentNick || '';
  document.getElementById('edit-move-img').value = '';

  const mediaBtn = document.getElementById('view-media-btn');
  if (currentVideo || currentDesc) {
    mediaBtn.style.display = 'block';
  } else {
    mediaBtn.style.display = 'none';
  }

  document.getElementById('edit-move-modal').classList.add('active');
}

function closeEditMoveModal() {
  document.getElementById('edit-move-modal').classList.remove('active');
}

function playMoveMediaFromEdit() {
  const nodeId = document.getElementById('edit-move-id').value;
  const nodeObj = nodesArray.find(n => n.id === nodeId);

  const videoToPlay = document.getElementById('edit-move-vid').value.trim();
  const descToRead = document.getElementById('edit-move-desc').value.trim();

  const title = nodeObj ? nodeObj.el.querySelector('.node-title').innerText : "Move";

  if (videoToPlay || descToRead) {
    closeEditMoveModal();
    playMoveMedia(videoToPlay, title, descToRead);
  } else {
    alert("No video or description linked to this move yet.");
  }
}

function saveEditedMove() {
  const nodeId = document.getElementById('edit-move-id').value;
  const nodeObj = nodesArray.find(n => n.id === nodeId);
  if (!nodeObj) return;

  const newVid = document.getElementById('edit-move-vid').value.trim();
  const newDesc = document.getElementById('edit-move-desc').value.trim();
  const newNick = document.getElementById('edit-move-nick').value.trim();

  nodeObj.videoUrl = newVid || null;
  nodeObj.description = newDesc || '';
  nodeObj.nickname = newNick;

  // Update DOM nickname
  let nickEl = nodeObj.el.querySelector('.node-nick');
  if (newNick) {
    if (!nickEl) {
      // Create it if it doesn't exist
      const bodyEl = nodeObj.el.querySelector('.node-body');
      const titleEl = nodeObj.el.querySelector('.node-title');
      nickEl = document.createElement('div');
      nickEl.className = 'node-nick';
      titleEl.after(nickEl);
    }
    nickEl.innerText = `"${newNick}"`;
  } else if (nickEl) {
    nickEl.remove();
  }

  const fileInput = document.getElementById('edit-move-img');
  const imgFile = fileInput.files[0];

  const videoFileInput = document.getElementById('edit-move-video-file');
  const videoFile = videoFileInput ? videoFileInput.files[0] : null;

  const closeModals = () => {
    closeEditMoveModal();
    // Clear file inputs
    fileInput.value = '';
    if (videoFileInput) videoFileInput.value = '';
  };

  if (imgFile || videoFile) {
    const processImage = () => {
      if (imgFile) {
        const reader = new FileReader();
        reader.onload = function (e) {
          nodeObj.el.querySelector('.node-img').src = e.target.result;
          if (!videoFile) closeModals();
        };
        reader.readAsDataURL(imgFile);
      }
    };

    const processVideo = () => {
      if (videoFile) {
        const reader = new FileReader();
        reader.onload = function (e) {
          nodeObj.videoUrl = e.target.result;
          closeModals();
        };
        reader.readAsDataURL(videoFile);
      }
    };

    if (imgFile && videoFile) {
      // Chain them
      const readerImg = new FileReader();
      readerImg.onload = function (e) {
        nodeObj.el.querySelector('.node-img').src = e.target.result;
        processVideo();
      };
      readerImg.readAsDataURL(imgFile);
    } else if (imgFile) {
      processImage();
    } else if (videoFile) {
      processVideo();
    }
  } else {
    closeModals();
  }
}

function deleteNode(nodeId) {
  const nodeObjIndex = nodesArray.findIndex(n => n.id === nodeId);
  if (nodeObjIndex === -1) return;

  const nodeObj = nodesArray[nodeObjIndex];

  // Remove element from DOM
  if (nodeObj.el && nodeObj.el.parentNode) {
    nodeObj.el.parentNode.removeChild(nodeObj.el);
  }

  // Remove from array
  nodesArray.splice(nodeObjIndex, 1);

  // Remove any connections attached to this node
  connections = connections.filter(conn => conn.fromNodeId !== nodeId && conn.toNodeId !== nodeId);

  // Redraw SVG connections
  drawConnections();
}

function deleteEditedMove() {
  if (confirm("Are you sure you want to remove this move from your board?")) {
    const nodeId = document.getElementById('edit-move-id').value;
    deleteNode(nodeId);
    closeEditMoveModal();
  }
}

// Global Keyboard Listener for Delete/Backspace on Selected Node
window.addEventListener('keydown', (e) => {
  // Only trigger if we are in the app view
  const appView = document.getElementById('app-view');
  if (!appView.classList.contains('active')) return;

  // Don't delete if they are typing in an input inside a modal
  if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;

  if (e.key === 'Delete' || e.key === 'Backspace') {
    const selectedNodeEl = document.querySelector('.board-node.selected');
    if (selectedNodeEl) {
      deleteNode(selectedNodeEl.id);
    }
  }
});
