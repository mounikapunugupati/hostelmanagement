/* =====================================================
   GLOBAL STATE
===================================================== */
let complaints = [];
let currentUser = null;
let studentStatusFilter = 'ALL';
let adminStatusFilter = 'ALL';
let studentCategoryFilter = 'all';
let adminHideResolved = false; // ✅ ADD
let modalLang = "en";
let modalOriginalData = {};
let adminLang = "en"; // ADMIN ONLY language


function refreshDashboard() {
    if (!currentUser) return;

    if (currentUser.role === "student") {
        loadStudentComplaints();
    } else if (currentUser.role === "admin") {
        loadAllComplaints();
    }
}


function normalizeStatus(status) {
    return status?.toLowerCase().replace('_', '-');
}
function updateHideButtons() {
    const hidden = isGloballyHidden();

    const sBtn = document.getElementById('studentHideToggleBtn');
    if (sBtn) {
        sBtn.textContent = hidden
            ? 'Unhide My Complaints'
            : 'Hide My Complaints';
    }

    const aBtn = document.getElementById('adminHideToggleBtn');
    if (aBtn) {
        aBtn.textContent = adminHideResolved
            ? 'Show Resolved Complaints'
            : 'Hide Resolved Complaints';
    }
}


    function getHiddenKey() {
    if (!currentUser || !currentUser.role) return 'hiddenComplaints_guest';
    return `hiddenComplaints_${currentUser.role}`;
}

function getHiddenComplaints() {
    return JSON.parse(localStorage.getItem(getHiddenKey()) || "[]");
}

function getGlobalHiddenKey() {
    return `globalHidden_${currentUser?.role}_${currentUser?.id || 'admin'}`;
}

function isGloballyHidden() {
    return localStorage.getItem(getGlobalHiddenKey()) === 'true';
}

function toggleGlobalHide() {
    const hidden = !isGloballyHidden();
    localStorage.setItem(getGlobalHiddenKey(), hidden);
    refreshDashboard();
}
/* =====================================================
   LOGIN VISIBILITY CONTROL
===================================================== */
function initLoginVisibility() {
    const roleGroup = document.getElementById("roleGroup");
    const studentGroup = document.getElementById("studentIdGroup");
    const adminGroup = document.getElementById("adminIdGroup");

    // On page load → hide everything except hostel
    if (roleGroup) roleGroup.style.display = "none";
    if (studentGroup) studentGroup.style.display = "none";
    if (adminGroup) adminGroup.style.display = "none";
}



/* =====================================================
   INIT
===================================================== */
function initApp() {
    setupEventListeners();
    restoreSession();// 🔥 restore session on refresh
    setInterval(() => {
        if (currentUser && currentUser.role === 'student') {
            loadStudentComplaints();
        }
    }, 300000);

}

/* =====================================================
   EVENT LISTENERS (SAFE – NO DUPLICATES)
===================================================== */
function setupEventListeners() {
    const authForm = document.getElementById('authForm');
    const complaintForm = document.getElementById('complaintForm');

    if (authForm && !authForm.dataset.bound) {
        authForm.addEventListener('submit', handleAuth);
        authForm.dataset.bound = "true";
    }

    if (complaintForm && !complaintForm.dataset.bound) {
        complaintForm.addEventListener('submit', submitComplaint);
        complaintForm.dataset.bound = "true";
    }

    document.querySelectorAll('input[name="role"]').forEach(r => {
        r.addEventListener('change', toggleRoleFields);
    });

    // HOSTEL → ROLE VISIBILITY
    document.querySelectorAll('input[name="hostel"]').forEach(radio => {
        radio.addEventListener('change', () => {

            // Show ROLE only after hostel is selected
            const roleGroup = document.getElementById("roleGroup");
            if (roleGroup) roleGroup.style.display = "block";

            // Reset role selection
            document.querySelectorAll('input[name="role"]').forEach(r => r.checked = false);

            // Hide ID fields until role is chosen
            const studentGroup = document.getElementById("studentIdGroup");
            const adminGroup = document.getElementById("adminIdGroup");

            if (studentGroup) studentGroup.style.display = "none";
            if (adminGroup) adminGroup.style.display = "none";
        });
    });


    // Profile button opens centered profile modal (supports multiple instances)
    document.querySelectorAll('.profile-btn').forEach(btn => {
        btn.addEventListener('click', function(e){
            e.stopPropagation();
            openProfileModalFor(btn);
            closeProfileDropdown();
        });
    });

    // clicking profile name inside dropdown opens centered profile modal
    document.querySelectorAll('.profile-name').forEach(el => {
        el.addEventListener('click', function(e){
            e.stopPropagation();
            const btn = el.closest('.profile')?.querySelector('.profile-btn');
            openProfileModalFor(btn || el);
            closeProfileDropdown();
        });
    });

    // Attach change-password and logout handlers (support multiple instances)
    document.querySelectorAll('.change-password-btn').forEach(b => b.addEventListener('click', function(e){ e.stopPropagation(); openChangePasswordModal(currentUser?.id, this); closeProfileDropdown(); }));
    document.querySelectorAll('.logout-action').forEach(b => b.addEventListener('click', function(e){ e.stopPropagation(); logout(); closeProfileDropdown(); }));

    // Close centered profile modal
    const closeProfileBtn = document.getElementById('closeProfileModalBtn');
    if (closeProfileBtn) closeProfileBtn.addEventListener('click', function(e){ closeProfileModal(); });

    // modal dialog actions
    const cpModalBtn = document.getElementById('changePasswordBtnModal');
    if (cpModalBtn) cpModalBtn.addEventListener('click', function(e){ openChangePasswordModal(currentUser?.id, this); });

    const logoutModalBtn = document.getElementById('logoutBtnModal');
    if (logoutModalBtn) logoutModalBtn.addEventListener('click', function(e){ logout(); });

    // Close any open dropdowns when clicking outside
    document.addEventListener('click', function(){
        closeProfileDropdown();
    });

    // Prevent clicks inside the dropdown from closing it
    document.querySelectorAll('.profile-dropdown').forEach(dd => dd.addEventListener('click', function(e){ e.stopPropagation(); }));

    // ESC key closes dropdowns and modals
    document.addEventListener('keydown', function(e){
        if (e.key === 'Escape') {
            closeProfileDropdown();
            closeModal();
            closeProfileModal();
            closePasswordModal();
        }
    });

    // clicking the backdrop (outside .modal-content) should close modals
    document.querySelectorAll('.modal').forEach(modal => {
        if (modal.dataset.backdropBound) return; // don't double-bind
        modal.addEventListener('click', function(e){
            if (e.target === modal) {
                if (modal.id === 'profileModal') closeProfileModal();
                else if (modal.id === 'passwordModal') closePasswordModal();
                else if (modal.id === 'complaintModal') closeModal();
            }
        });
        modal.dataset.backdropBound = 'true';
    });

    toggleRoleFields();

    // Sidebar category clicks (student)
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.addEventListener('click', function(){
            const cat = this.dataset.category || 'all';
            filterStudentComplaints(cat);
        });
    });
    document.getElementById('studentHideToggleBtn')
        ?.addEventListener('click', toggleGlobalHide);

    document.getElementById('adminHideToggleBtn')
        ?.addEventListener('click', () => {
            adminHideResolved = !adminHideResolved;
            renderAdminDashboard();
        });
    //toggle button for translation
    document
        .getElementById("adminLangToggleBtn")
        ?.addEventListener("click", toggleAdminLanguage);



    // Ensure ID fields are hidden by default
    toggleRoleFields();
}

/* =====================================================
   SESSION RESTORE (AUTO LOGIN)
===================================================== */
function restoreSession() {
    const hostel = sessionStorage.getItem("hostel");

    // ❌ No hostel → no DB access
    if (!hostel) {
        document.getElementById('loginPage').style.display = 'flex';
        return;
    }

    fetch("http://localhost:8080/me", {
        credentials: "include",
        headers: {
            "X-Hostel": hostel
        }
    })
        .then(res => {
            if (!res.ok) throw new Error();
            return res.json();
        })
        .then(user => {
            currentUser = user;
            showDashboard(user.role);
            showProfileAfterLogin();
        })
        .catch(() => {
            document.getElementById('loginPage').style.display = 'flex';
        });
}


/* =====================================================
   AUTH / LOGIN
===================================================== */
function handleAuth(e) {
    e.preventDefault();

    const password = document.getElementById('password').value;
    const role = document.querySelector('input[name="role"]:checked')?.value;

    if (!role) return alert("Please select role");

    const id = role === 'student'
        ? document.getElementById('studentId').value.trim()
        : document.getElementById('adminId').value.trim();

    if (!id || !password) return alert("Please fill all fields");

    const hostel = document.querySelector('input[name="hostel"]:checked')?.value;
    if (!hostel) return alert("Please select hostel");

    sessionStorage.setItem("hostel", hostel);

    fetch("http://localhost:8080/login", {
        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            "X-Hostel": hostel   // 🔥 VERY IMPORTANT
        },
        body: JSON.stringify({ id, password, role })
    })

        .then(res => {
            if (!res.ok) throw new Error("Invalid credentials");
            return res.json();
        })
        .then(user => {

            // 🔐 ROLE VALIDATION (BUG 4 FIX)
            if (user.role !== role) {
                alert("Role mismatch. Please select the correct role.");
                return;
            }

            currentUser = user;
            showDashboard(user.role);
            showProfileAfterLogin();
            document.getElementById('authForm').reset();
        })

        .catch(err => alert(err.message));

}

/* =====================================================
   ROLE FIELD TOGGLE
===================================================== */
function toggleRoleFields() {
    const role = document.querySelector('input[name="role"]:checked')?.value;

    const stu = document.getElementById('studentIdGroup');
    const adm = document.getElementById('adminIdGroup');

    if (!role) {
        if (stu) stu.style.display = 'none';
        if (adm) adm.style.display = 'none';
        return;
    }

    if (stu) stu.style.display = role === 'student' ? 'block' : 'none';
    if (adm) adm.style.display = role === 'admin' ? 'block' : 'none';
}


/* =====================================================
   DASHBOARD SWITCH
===================================================== */
function showDashboard(role) {
    document.body.classList.remove("login-bg");
    document.getElementById('loginPage').style.display = 'none';

    // ensure only one dashboard is active
    document.getElementById('studentDashboard').classList.remove('active');
    document.getElementById('adminDashboard').classList.remove('active');

    if (role === 'student') {
        document.getElementById('studentDashboard').classList.add('active');
        loadStudentComplaints();
    } else {
        document.getElementById('adminDashboard').classList.add('active');
        loadAllComplaints();
    }
    showFooter();
}

/* =====================================================
   SUBMIT COMPLAINT (STUDENT)
===================================================== */
function submitComplaint(e) {
    e.preventDefault();

    const complaint = {
        title: document.getElementById("complaintTitle").value,
        description: document.getElementById("complaintDesc").value,
        category: document.getElementById("complaintCategory").value
    };

    fetch("http://localhost:8080/complaints", {

        method: "POST",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            "X-Hostel": sessionStorage.getItem("hostel")
        }
        ,
        body: JSON.stringify(complaint)
    })
        .then(res => {
            if (!res.ok) {
                return res.text().then(msg => {
                    throw new Error(msg || "Server error");
                });
            }
            return res.text();
        })
        .then(() => {
            alert("Complaint submitted successfully");
            document.getElementById("complaintForm").reset();
            loadStudentComplaints();
        })
        .catch(err => {
            alert("Complaint NOT stored ❌\n" + err.message);
        });
}

/* =====================================================
   LOAD STUDENT COMPLAINTS
===================================================== */
function loadStudentComplaints() {
    if (!currentUser || !currentUser.id) {
        // no user, show empty state
        complaints = [];
        renderStudentDashboard();
        return;
    }

    fetch(`http://localhost:8080/complaints/student/${currentUser.id}`, {
        headers: {
            "Content-Type": "application/json",
            "X-Hostel": sessionStorage.getItem("hostel")
        },

        credentials: "include"
    })
        .then(res => res.json())
        .then(data => {
            complaints = data;
            renderStudentDashboard();
        });
}

/* =====================================================
   LOAD ALL COMPLAINTS (ADMIN)
===================================================== */
function loadAllComplaints() {
    fetch("http://localhost:8080/complaints", {
        headers: {
            "Content-Type": "application/json",
            "X-Hostel": sessionStorage.getItem("hostel")
        },

        credentials: "include"
    })
        .then(res => res.json())
        .then(data => {
            complaints = data;
            renderAdminDashboard();
        });
}

/* =====================================================
   STUDENT DASHBOARD
===================================================== */
function renderStudentDashboard() {
    document.getElementById('studentTotalComplaints').textContent = complaints.length;

    document.getElementById('studentOpenComplaints').textContent =
        complaints.filter(c => normalizeStatus(c.status) === 'open').length;

    document.getElementById('studentProgressComplaints').textContent =
        complaints.filter(c => normalizeStatus(c.status) === 'in-progress').length;

    document.getElementById('studentResolvedComplaints').textContent =
        complaints.filter(c => normalizeStatus(c.status) === 'resolved').length;

    let filtered = complaints;

    // 🔹 1. GLOBAL HIDE
    if (isGloballyHidden()) {
        filtered = [];
    }

    // 🔹 2. STATUS FILTER
    if (studentStatusFilter !== 'ALL') {
        filtered = filtered.filter(
            c => normalizeStatus(c.status) === studentStatusFilter
        );
    }

    // 🔹 3. CATEGORY FILTER
    if (studentCategoryFilter !== 'all') {
        filtered = filtered.filter(
            c => c.category.toLowerCase() === studentCategoryFilter.toLowerCase()
        );
    }

    // 🔹 4. SORT
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    renderComplaintsList('studentComplaints', filtered, false);
    updateHideButtons();
}



    /* =====================================================
       ADMIN DASHBOARD
    ===================================================== */
function renderAdminDashboard() {
    document.getElementById('adminTotalComplaints').textContent = complaints.length;

    document.getElementById('adminOpenComplaints').textContent =
        complaints.filter(c => normalizeStatus(c.status) === 'open').length;

    document.getElementById('adminProgressComplaints').textContent =
        complaints.filter(c => normalizeStatus(c.status) === 'in-progress').length;

    document.getElementById('adminResolvedComplaints').textContent =
        complaints.filter(c => normalizeStatus(c.status) === 'resolved').length;

    filterAdminComplaints();
    updateHideButtons();
}


/* filters for complaints */

function setStudentStatusFilter(status) {
    studentStatusFilter = status;
    renderStudentDashboard();
}

function setAdminStatusFilter(status) {
    adminStatusFilter = status;

    // 🔥 sync stat cards → dropdown
    const statusDropdown = document.getElementById('adminStatusFilter');
    if (statusDropdown) {
        statusDropdown.value = status === 'ALL' ? 'all' : status;
    }

    filterAdminComplaints(); // ✅ reuse existing logic
}

    /* =====================================================
       RENDER COMPLAINT LIST
    ===================================================== */
function renderComplaintsList(elementId, list, isAdmin) {
    const container = document.getElementById(elementId);

    if (!list.length) {
        container.innerHTML = "<p>No complaints found</p>";
        return;
    }

    const hidden = getHiddenComplaints();

    container.innerHTML = list.map(c => {
        const isHidden = hidden.includes(c.id);

        return `
        <div class="complaint-item ${isHidden ? 'hidden-complaint' : ''}" data-id="${c.id}">
            <h4>${c.title}</h4>
            <p>${c.description}</p>
            <p>
            <span class="status-badge status-${normalizeStatus(c.status)}">
                 ${c.status.toUpperCase()}
            </span>
            </p>


            


        </div>
    `;
    }).join('');


    // attach click handler to each generated complaint so modal can open
    container.querySelectorAll('.complaint-item').forEach(el => {
        el.addEventListener('click', function(){
            const id = Number(this.dataset.id);
            showComplaintModal(id, isAdmin);
        });
    });

    // prevent interactive controls inside complaint from opening modal
    container.querySelectorAll('.complaint-item select, .complaint-item button, .complaint-item input').forEach(el => {
        el.addEventListener('click', function(e){ e.stopPropagation(); });
    });
}

/* =====================================================
   UPDATE STATUS (ADMIN) – EXISTENCE CHECK
===================================================== */
function updateComplaintStatus(id, status) {

    const exists = complaints.find(c => c.id === id);
    if (!exists) {
        alert("Complaint not found");
        return;
    }

    fetch(`http://localhost:8080/complaints/${id}/status`, {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            "X-Hostel": sessionStorage.getItem("hostel")
        },
        body: JSON.stringify({ status })
    })
        .then(() => {
            alert("Status updated successfully");
            loadAllComplaints();
        })
        .catch(() => alert("Error updating status"));
}


/* =====================================================
   CHANGE PASSWORD
===================================================== */
function changePassword() {
    const oldP = document.getElementById('oldPasswordInput').value;
    const newP = document.getElementById('newPasswordInput').value;
    const confirmP = document.getElementById('confirmPasswordInput').value;

    if (!oldP || !newP || !confirmP) return alert("Fill all fields");
    if (newP !== confirmP) return alert("Passwords do not match");

    fetch("http://localhost:8080/change-password", {
        method: "PUT",
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            "X-Hostel": sessionStorage.getItem("hostel")
        },
        body: JSON.stringify({
            id: currentUser.id,
            newPassword: newP
        })
    })
        .then(() => {
            alert("Password changed successfully");

            // ✅ close password modal properly
            closePasswordModal();


        })
        .catch(() => alert("Error changing password"));
}

/* =====================================================
   UI HELPERS (profile, filtering, modals)
===================================================== */

function getColorForString(str) {
    const colors = ['#06b6d4','#0ea5e9','#7c3aed','#ef4444','#f97316','#22c55e','#f43f5e','#0ea5e9'];
    if (!str) return colors[0];
    let sum = 0;
    for (let i = 0; i < str.length; i++) sum += str.charCodeAt(i);
    return colors[sum % colors.length];
}

let _lastProfileBtn = null;

function setProfileElements() {
    const key = currentUser ? (currentUser.name || currentUser.id || '') : '';
    const initial = key ? key[0].toUpperCase() : 'U';
    const color = getColorForString(key);

    document.querySelectorAll('.initial').forEach(el => {
        el.textContent = initial;
        el.style.background = color;
    });

    document.querySelectorAll('.avatar-initial').forEach(el => {
        el.textContent = initial;
        el.style.background = color;
        el.style.color = '#fff';
    });

    document.querySelectorAll('.profile-name').forEach(el => { el.textContent = currentUser?.name || (currentUser?.id || 'User'); });
    document.querySelectorAll('.profile-id').forEach(el => { el.textContent = currentUser?.id || ''; });
}
function showProfileAfterLogin() {
    if (!currentUser) return;

    document.querySelectorAll('.profile').forEach(p => {
        p.style.display = 'flex';
    });

    setProfileElements(); // already exists in your JS
}


// Toggle a dropdown for a profile button and close any other open dropdowns
function toggleProfileDropdown(btn) {
    const profile = btn.closest('.profile');
    if (!profile) return;
    const dd = profile.querySelector('.profile-dropdown');
    if (!dd) return;
    const isOpen = dd.getAttribute('aria-hidden') === 'false';
    // close others first
    closeProfileDropdown();
    if (!isOpen) {
        dd.setAttribute('aria-hidden', 'false');
        btn.setAttribute('aria-expanded', 'true');
        setProfileElements();
    }
}

function closeProfileDropdown() {
    document.querySelectorAll('.profile-dropdown[aria-hidden="false"]').forEach(dd => {
        dd.setAttribute('aria-hidden', 'true');
        const btn = dd.closest('.profile')?.querySelector('.profile-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
    });
}

function openProfileModalFor(btn) {
    _lastProfileBtn = btn || null;
    setProfileElements();
    const modal = document.getElementById('profileModal');
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('active');
    // if a button was used to open, mark it expanded for accessibility
    try { if (btn && btn.setAttribute) btn.setAttribute('aria-expanded', 'true'); } catch (e) {}
    const closeBtn = document.getElementById('closeProfileModalBtn');
    if (closeBtn) closeBtn.focus();
}

function closeProfileModal() {
    const modal = document.getElementById('profileModal');
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('active');
    if (_lastProfileBtn) {
        try { _lastProfileBtn.focus(); _lastProfileBtn.setAttribute('aria-expanded', 'false'); } catch (e) {}
        _lastProfileBtn = null;
    }
    // also close any dropdowns for consistency
    closeProfileDropdown();
}

function openChangePasswordModal(userId, opener) {
    const modal = document.getElementById('passwordModal');
    if (!modal) return;
    modal.dataset.userId = userId;
    document.getElementById('oldPasswordInput').value = '';
    document.getElementById('newPasswordInput').value = '';
    document.getElementById('confirmPasswordInput').value = '';
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('active');
    // ensure the password modal is stacked above other modals
    modal.style.zIndex = 1200;
    // if profile modal is open, push it down visually and disable interaction
    const profileModal = document.getElementById('profileModal');
    if (profileModal && profileModal.classList.contains('active')) {
        profileModal.classList.add('under');
        profileModal.style.pointerEvents = 'none';
    }
    // prevent the page from jumping by disabling body scroll and compensating for scrollbar width
    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollBarWidth > 0) {
        modal.dataset.scrollComp = String(scrollBarWidth);
        document.body.style.paddingRight = scrollBarWidth + 'px';
    }
    document.body.style.overflow = 'hidden';
    // remember opener for returning focus when modal closes
    if (opener) _lastProfileBtn = opener;
    // focus the first input without scrolling
    const firstInput = document.getElementById('oldPasswordInput') || document.getElementById('newPasswordInput');
    try { firstInput && firstInput.focus({ preventScroll: true }); } catch (e) { firstInput && firstInput.focus(); }
}

function closePasswordModal() {
    const modal = document.getElementById('passwordModal');
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('active');
    // clear z-index override
    modal.style.zIndex = '';
    // restore body scroll and remove scrollbar compensation
    document.body.style.overflow = '';
    if (modal.dataset.scrollComp) {
        document.body.style.paddingRight = '';
        delete modal.dataset.scrollComp;
    }
    // return focus to opener if available
    if (_lastProfileBtn) {
        try { _lastProfileBtn.focus(); } catch (e) {}
        _lastProfileBtn = null;
    }
    // if profile was pushed down, restore it
    const profileModal = document.getElementById('profileModal');
    if (profileModal) {
        profileModal.classList.remove('under');
        profileModal.style.pointerEvents = '';
    }
}

function filterStudentComplaints(category) {
    // store selected category
    studentCategoryFilter = category;

    // update sidebar active state
    document.querySelectorAll('.sidebar-item')
        .forEach(item => item.classList.remove('active'));

    document
        .querySelector(`.sidebar-item[data-category="${category}"]`)
        ?.classList.add('active');

    // re-render dashboard (single source of truth)
    renderStudentDashboard();
}


function filterAdminComplaints() {
    const statusFilter = adminStatusFilter !== 'ALL'
        ? adminStatusFilter
        : (document.getElementById('adminStatusFilter')?.value || 'all');

    const categoryFilter = document.getElementById('adminCategoryFilter')?.value || 'all';

    let filtered = [...complaints]; // start from ALL complaints

    // ✅ STATUS (dropdown)
    if (statusFilter !== 'all') {
        filtered = filtered.filter(
            c => normalizeStatus(c.status) === statusFilter
        );
    }

    // ✅ CATEGORY (dropdown)
    if (categoryFilter !== 'all') {
        filtered = filtered.filter(
            c => c.category.toLowerCase() === categoryFilter.toLowerCase()
        );
    }

    // ✅ HIDE RESOLVED (button)
    if (adminHideResolved) {
        filtered = filtered.filter(
            c => normalizeStatus(c.status) !== 'resolved'
        );
    }

    // ✅ SORT newest first
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    renderComplaintsList('adminComplaints', filtered, true);
}


function showComplaintModal(complaintId, isAdmin) {
    const complaint = complaints.find(c => c.id === complaintId);
    modalLang = "en";

    modalOriginalData = {
        title: complaint.title,
        category: complaint.category,
        status: complaint.status,
        description: complaint.description,
        adminResponse: complaint.adminResponse || "",
        created: formatDateTime(complaint.createdAt),
        student: complaint.studentId
    };

    if (!complaint) return alert('Complaint not found');

    const modal = document.getElementById('complaintModal');
    const modalBody = document.getElementById('modalBody');

    let html = `
<div>

    <!-- Title -->
    <div style="margin-bottom:20px;">
        <label>Title</label>
        <div id="modalTitle">${complaint.title}</div>
    </div>

    <!-- Category -->
    <div style="margin-bottom:20px;">
        <label>Category</label>
        <div id="modalCategory">${complaint.category}</div>
    </div>

    <!-- Status -->
    <div style="margin-bottom:20px;">
        <label>Status</label>
        <div id="modalStatus">
            ${isAdmin ? `
                <select id="statusUpdate">
                    <option value="open" ${complaint.status === 'open' ? 'selected' : ''}>Open</option>
                    <option value="in-progress" ${complaint.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                    <option value="resolved" ${complaint.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                </select>
            ` : `
                <span class="status-${complaint.status}">
                    ${complaint.status.toUpperCase()}
                </span>
            `}
        </div>
    </div>

    <!-- Admin Response -->
    ${isAdmin ? `
        <div style="margin-bottom:20px;">
            <label>Admin Response</label>
            <textarea id="adminResponse" style="width:100%;">${complaint.adminResponse || ''}</textarea>
        </div>
    ` : complaint.adminResponse ? `
        <div style="margin-bottom:20px;">
            <label>Admin Response</label>
            <div id="modalAdminResponse">${complaint.adminResponse}</div>
        </div>
    ` : ''}

    <!-- Description -->
    <div style="margin-bottom:20px;">
        <label>Description</label>
        <div id="complaintDescription">${complaint.description}</div>
    </div>

    <!-- Created -->
    <div style="margin-bottom:20px;">
        <label>Created</label>
        <div id="modalCreated">${formatDateTime(complaint.createdAt)}</div>
    </div>
    

    <!-- Student (admin only) -->
    ${isAdmin ? `
        <div style="margin-bottom:20px;">
            <label>Student</label>
            <div id="modalStudent">${complaint.studentId}</div>
        </div>

        <button id="updateStatusBtn">Update</button>
    ` : ''}
    <div style="margin-top:10px;">
            <button id="translateBtn">Translate to Telugu</button>
    </div>

</div>
`;

    modalBody.innerHTML = html;
    modal.classList.add('active');

//description for translate
    const translateBtn = document.getElementById("translateBtn");

    translateBtn.onclick = async () => {
        // 🔁 BACK TO ENGLISH
        if (modalLang === "te") {
            applyModalEnglish(isAdmin);
            modalLang = "en";
            translateBtn.textContent = "Translate to Telugu";
            return;
        }

        // 🔁 TRANSLATE TO TELUGU
        translateBtn.textContent = "Translating...";

        try {
            const translated = {};

            for (const key in modalOriginalData) {

                // 🚫 DO NOT TRANSLATE DATE
                if (key === "created") {
                    translated.created = modalOriginalData.created;
                    continue;
                }

                if (!modalOriginalData[key]) continue;

                const res = await fetch("http://localhost:8080/translate", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Hostel": sessionStorage.getItem("hostel") // 🔥 FIX
                    },
                    body: JSON.stringify({
                        text: modalOriginalData[key],
                        targetLang: "te"
                    })
                });

                const data = await res.json();
                translated[key] = data.translatedText || modalOriginalData[key];
            }


            applyModalTelugu(translated, isAdmin);
            modalLang = "te";
            translateBtn.textContent = "Back to English";

        } catch (e) {
            alert("Translation failed");
            translateBtn.textContent = "Translate to Telugu";
        }
    };





    // lock resolved
    if (complaint.status === 'resolved') {
        const sel = document.getElementById('statusUpdate');
        const btn = document.getElementById('updateStatusBtn');
        if (sel) sel.disabled = true;
        if (btn) btn.disabled = true;
    }


    // update handler
    // update handler (ADMIN)
    if (isAdmin) {
        document.getElementById('updateStatusBtn')
            ?.addEventListener('click', () => {

                const status = document.getElementById('statusUpdate').value;
                const adminResponse = document
                    .getElementById('adminResponse')
                    ?.value
                    .trim();

                const payload = {status};

                // ✅ send adminResponse only if typed
                if (adminResponse) {
                    payload.adminResponse = adminResponse;
                }

                fetch(`http://localhost:8080/complaints/${complaintId}/status`, {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Hostel": sessionStorage.getItem("hostel") // 🔥 FIX
                    },
                    body: JSON.stringify(payload)
                })
                    .then(() => {
                        alert("Updated status successfully");
                        closeModal();
                        loadAllComplaints();
                    });
            });
    }
}
//created at
function formatDateTime(dateTime) {
    const d = new Date(dateTime);
    return d.toLocaleString();
}
function closeModal() {
    document.getElementById('complaintModal')?.classList.remove('active');
}

//translation models
function applyModalTelugu(t, isAdmin) {
    document.getElementById("modalTitle").textContent = t.title;
    document.getElementById("modalCategory").textContent = t.category;
    document.getElementById("complaintDescription").textContent = t.description;
    document.getElementById("modalCreated").textContent = t.created;

    if (t.adminResponse && document.getElementById("modalAdminResponse")) {
        document.getElementById("modalAdminResponse").textContent = t.adminResponse;
    }

    const labels = document.querySelectorAll("#modalBody label");
    labels.forEach(label => {
        if (label.textContent === "Title") label.textContent = "శీర్షిక";
        if (label.textContent === "Category") label.textContent = "వర్గం";
        if (label.textContent === "Status") label.textContent = "స్థితి";
        if (label.textContent === "Admin Response") label.textContent = "నిర్వాహక స్పందన";
        if (label.textContent === "Description") label.textContent = "వివరణ";
        if (label.textContent === "Created") label.textContent = "సృష్టించిన తేదీ";
        if (label.textContent === "Student") label.textContent = "విద్యార్థి";
    });
}

function applyModalEnglish(isAdmin) {
    document.getElementById("modalTitle").textContent = modalOriginalData.title;
    document.getElementById("modalCategory").textContent = modalOriginalData.category;
    document.getElementById("complaintDescription").textContent = modalOriginalData.description;
    document.getElementById("modalCreated").textContent = modalOriginalData.created;

    if (modalOriginalData.adminResponse && document.getElementById("modalAdminResponse")) {
        document.getElementById("modalAdminResponse").textContent =
            modalOriginalData.adminResponse;
    }

    const labels = document.querySelectorAll("#modalBody label");
    labels.forEach(label => {
        if (label.textContent === "శీర్షిక") label.textContent = "Title";
        if (label.textContent === "వర్గం") label.textContent = "Category";
        if (label.textContent === "స్థితి") label.textContent = "Status";
        if (label.textContent === "నిర్వాహక స్పందన") label.textContent = "Admin Response";
        if (label.textContent === "వివరణ") label.textContent = "Description";
        if (label.textContent === "సృష్టించిన తేదీ") label.textContent = "Created";
        if (label.textContent === "విద్యార్థి") label.textContent = "Student";
    });
}



//translate function
function translateText(text, targetLang) {
    return fetch("http://localhost:8080/translate", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-Hostel": sessionStorage.getItem("hostel")
        },
        body: JSON.stringify({
            text: text,
            targetLang: targetLang
        })
    })
        .then(res => {
            if (!res.ok) throw new Error("Translate failed");
            return res.json();
        })
        .then(data => data.translatedText);
}
//toggle button
function toggleAdminLanguage() {
    adminLang = adminLang === "en" ? "te" : "en";

    const btn = document.getElementById("adminLangToggleBtn");
    if (btn) {
        btn.textContent = adminLang === "en" ? "తెలుగు" : "English";
    }

    translateAdminDashboard();
}
//translate buttons
function translateAdminDashboard() {

    // 🔁 BACK TO ENGLISH
    if (adminLang === "en") {
        restoreAdminEnglish();
        renderAdminDashboard(); // re-render complaints
        return;
    }

    const uiMap = {
        "Admin Dashboard": "నిర్వాహక డాష్‌బోర్డ్",
        "Total Complaints": "మొత్తం ఫిర్యాదులు",
        "Open": "తెరవబడినవి",
        "In Progress": "పరిష్కారంలో ఉన్నవి",
        "Resolved": "పరిష్కరించబడినవి",
        "All Complaints": "అన్ని ఫిర్యాదులు",
        "Hide Resolved Complaints": "పరిష్కరించినవి దాచు",
        "Show Resolved Complaints": "పరిష్కరించినవి చూపు",
        "Filter by:": "ఫిల్టర్ చేయండి:"
    };

    document.querySelectorAll("h1, h2, h3, label, button").forEach(el => {
        const text = el.textContent.trim();
        if (uiMap[text]) {
            el.dataset.en = text;   // store original
            el.textContent = uiMap[text];
        }
    });

    translateAdminComplaints();
}
async function translateAdminComplaints() {
    const items = document.querySelectorAll(
        "#adminComplaints .complaint-item"
    );

    for (const item of items) {
        const titleEl = item.querySelector("h4");
        const descEl = item.querySelector("p");

        if (!titleEl || !descEl) continue;

        // Save English once
        if (!titleEl.dataset.en) titleEl.dataset.en = titleEl.textContent;
        if (!descEl.dataset.en) descEl.dataset.en = descEl.textContent;

        // Restore English
        if (adminLang === "en") {
            titleEl.textContent = titleEl.dataset.en;
            descEl.textContent = descEl.dataset.en;
            continue;
        }

        // Translate title
        const titleRes = await fetch("http://localhost:8080/translate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Hostel": sessionStorage.getItem("hostel")
            },
            body: JSON.stringify({
                text: titleEl.dataset.en,
                targetLang: "te"
            })
        });

        const titleData = await titleRes.json();

        // Translate description
        const descRes = await fetch("http://localhost:8080/translate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Hostel": sessionStorage.getItem("hostel")
            },
            body: JSON.stringify({
                text: descEl.dataset.en,
                targetLang: "te"
            })
        });

        const descData = await descRes.json();

        titleEl.textContent = titleData.translatedText;
        descEl.textContent = descData.translatedText;
    }
}
function restoreAdminEnglish() {
    document.querySelectorAll("[data-en]").forEach(el => {
        el.textContent = el.dataset.en;
    });
}



/* =====================================================
  FOOTER CONTROL
===================================================== */
function showFooter() {
    const footer = document.getElementById("appFooter");
    if (footer) footer.style.display = "block";
}

function hideFooter() {
    const footer = document.getElementById("appFooter");
    if (footer) footer.style.display = "none";
}




/* =====================================================
   LOGOUT
===================================================== */
function logout() {
    fetch("http://localhost:8080/logout", {
        method: "POST",
        credentials: "include",
        headers: {
            "X-Hostel": sessionStorage.getItem("hostel")
        }
    })
        .then(() => {
            sessionStorage.clear(); // 🔥 remove hostel + user
            currentUser = null;
            location.reload();
        });
}


/* =====================================================
   START APP
===================================================== */

// Hide footer on page load (login page)
document.addEventListener("DOMContentLoaded", () => {
    document.body.classList.add("login-bg");
    hideFooter();
    initLoginVisibility();
    initApp();
});
