// 기본 더미 데이터
const DEFAULT_NOTES = [
    {
        id: "1",
        univ: "서울대학교",
        dept: "컴퓨터공학과",
        subject: "컴퓨팅 사고",
        week: "3주차",
        title: "컴퓨팅 사고와 알고리즘 기초 필기본",
        price: 500,
        fileName: "computing_thinking_w3.pdf",
        fileType: "pdf",
        fileData: "본 자료는 알고리즘 성능(Big-O) 분석 및 순서도 개념 정리를 수록하고 있습니다. (예시 데이터)",
        sellerId: "seller1",
        downloads: 12
    },
    {
        id: "2",
        univ: "연세대학교",
        dept: "경영학과",
        subject: "마케팅원론",
        week: "기말고사 요약",
        title: "마케팅원론 기말고사 핵심 요약본 (A+ 보장)",
        price: 1200,
        fileName: "marketing_final.pdf",
        fileType: "pdf",
        fileData: "STP 전략, 4P 믹스, 브랜드 자산 파트 핵심 요약자료입니다. (예시 데이터)",
        sellerId: "seller2",
        downloads: 45
    },
    {
        id: "3",
        univ: "고려대학교",
        dept: "경제학과",
        subject: "미시경제학",
        week: "5주차",
        title: "미시경제학 소비자 선택 이론 녹음본 파일",
        price: 800,
        fileName: "micro_economics_w5.mp3",
        fileType: "mp3",
        fileData: "소비자 선택 이론과 한계대체율 부분 교수님 설명 녹음본입니다. (예시 데이터)",
        sellerId: "seller3",
        downloads: 8
    }
];

// 기본 가입된 유저 리스트 (회원 가입 DB 대용)
const DEFAULT_USERS = [
    { username: "student1", password: "123", nickname: "에이쁠러", points: 2000, purchased: ["1"] },
    { username: "student2", password: "123", nickname: "필기왕", points: 5000, purchased: ["2"] }
];

// 상태 관리
let state = {
    all_notes: [],
    users_db: [], // 전체 유저 정보
    currentUser: null, // 로그인한 유저 객체
    activeTab: "buy", // 'buy' or 'sell' or 'mypage'
    searchTerm: "",
    selectedNote: null // 상세 보기/다운로드 팝업용
};

// 초기화
function init() {
    // 1. 자료 목록 초기화
    const storedNotes = localStorage.getItem("all_notes");
    if (storedNotes) {
        state.all_notes = JSON.parse(storedNotes);
    } else {
        state.all_notes = DEFAULT_NOTES;
        localStorage.setItem("all_notes", JSON.stringify(state.all_notes));
    }

    // 2. 유저 DB 초기화
    const storedUsers = localStorage.getItem("users_db");
    if (storedUsers) {
        state.users_db = JSON.parse(storedUsers);
    } else {
        state.users_db = DEFAULT_USERS;
        localStorage.setItem("users_db", JSON.stringify(state.users_db));
    }

    // 3. 현재 로그인 세션 확인
    const storedSession = localStorage.getItem("currentUser");
    if (storedSession) {
        state.currentUser = JSON.parse(storedSession);
    }

    updateAuthHeader();
    renderNotes();
    setupEventListeners();
}

// 헤더 UI 및 포인트 정보 동기화
function updateAuthHeader() {
    const guestArea = document.getElementById("guestArea");
    const userArea = document.getElementById("userArea");
    
    if (state.currentUser) {
        // 로그인 상태
        guestArea.style.display = "none";
        userArea.style.display = "flex";
        
        document.getElementById("userNickname").textContent = state.currentUser.nickname;
        document.querySelectorAll(".point-value").forEach(el => {
            el.textContent = state.currentUser.points.toLocaleString();
        });
    } else {
        // 비로그인 상태
        guestArea.style.display = "flex";
        userArea.style.display = "none";
        document.querySelectorAll(".point-value").forEach(el => {
            el.textContent = "0";
        });
    }
}

// 회원 정보 저장 (유저 DB 및 현재 로그인 세션 갱신)
function saveUserData() {
    if (!state.currentUser) return;
    
    // 유저 DB에서 현재 로그인한 유저의 정보를 찾아 업데이트
    const userIndex = state.users_db.findIndex(u => u.username === state.currentUser.username);
    if (userIndex !== -1) {
        state.users_db[userIndex] = state.currentUser;
        localStorage.setItem("users_db", JSON.stringify(state.users_db));
    }
    localStorage.setItem("currentUser", JSON.stringify(state.currentUser));
}

// 회원가입 함수
function register(username, password, nickname) {
    // 중복 아이디 확인
    const isExist = state.users_db.some(u => u.username === username);
    if (isExist) {
        showToast("이미 존재하는 아이디입니다.", "error");
        return false;
    }

    const newUser = {
        username: username,
        password: password,
        nickname: nickname,
        points: 1000, // 신규 가입 웰컴 포인트 1,000P
        purchased: []
    };

    state.users_db.push(newUser);
    localStorage.setItem("users_db", JSON.stringify(state.users_db));
    showToast("회원가입이 완료되었습니다! (1,000P 지급)", "success");
    return true;
}

// 로그인 함수
function login(username, password) {
    const user = state.users_db.find(u => u.username === username && u.password === password);
    if (!user) {
        showToast("아이디 또는 비밀번호가 잘못되었습니다.", "error");
        return false;
    }

    state.currentUser = user;
    localStorage.setItem("currentUser", JSON.stringify(state.currentUser));
    updateAuthHeader();
    renderNotes();
    showToast(`${user.nickname}님, 환영합니다!`, "success");
    return true;
}

// 로그아웃 함수
function logout() {
    state.currentUser = null;
    localStorage.removeItem("currentUser");
    updateAuthHeader();
    renderNotes();
    switchTab("buy");
    showToast("로그아웃 되었습니다.", "success");
}

// 강의자료 업로드 함수 (로그인한 유저 정보 연결)
function upload_note(univ, dept, subject, week, title, price, fileName, fileData, fileType) {
    if (!state.currentUser) {
        showToast("로그인이 필요합니다.", "error");
        openAuthModal("login");
        return;
    }

    const newNote = {
        id: Date.now().toString(),
        univ: univ || "기타 대학교",
        dept: dept || "자유전공",
        subject: subject || "미지정 과목",
        week: week || "전체",
        title: title,
        price: parseInt(price, 10) || 0,
        fileName: fileName || "notes.pdf",
        fileType: fileType || "pdf",
        fileData: fileData || "강의 필기 요약 내용입니다.",
        sellerId: state.currentUser.username, // 현재 로그인 유저
        downloads: 0
    };

    state.all_notes.unshift(newNote);
    localStorage.setItem("all_notes", JSON.stringify(state.all_notes));
    showToast("자료가 성공적으로 등록되었습니다!", "success");
    
    switchTab("buy");
    renderNotes();
}

// 자료 목록 및 검색 렌더링
function renderNotes() {
    const listContainer = document.getElementById("noteList");
    if (!listContainer) return;

    listContainer.innerHTML = "";
    
    const filteredNotes = [];
    const query = state.searchTerm.toLowerCase().trim();

    for (let i = 0; i < state.all_notes.length; i++) {
        const note = state.all_notes[i];
        if (query === "" || 
            note.subject.toLowerCase().includes(query) || 
            note.title.toLowerCase().includes(query) ||
            note.dept.toLowerCase().includes(query)) {
            filteredNotes.push(note);
        }
    }

    if (filteredNotes.length === 0) {
        listContainer.innerHTML = `
            <div class="empty-state">
                <svg width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.603 10.602z"></path></svg>
                <p>일치하는 강의 자료를 찾을 수 없습니다.</p>
            </div>
        `;
        return;
    }

    filteredNotes.forEach(note => {
        // 로그인 상태 및 구매 여부 체크
        let isPurchased = false;
        if (state.currentUser) {
            isPurchased = state.currentUser.purchased.includes(note.id) || note.sellerId === state.currentUser.username;
        }

        const card = document.createElement("div");
        card.className = "note-card";
        card.innerHTML = `
            <div class="note-header">
                <div class="note-tags">
                    <span class="tag tag-univ">${escapeHtml(note.univ)}</span>
                    <span class="tag tag-dept">${escapeHtml(note.dept)}</span>
                    <span class="tag tag-week">${escapeHtml(note.week)}</span>
                </div>
            </div>
            <div class="note-title">${escapeHtml(note.title)}</div>
            <div class="file-preview-banner">
                <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"></path></svg>
                <span>${escapeHtml(note.fileName)} (${note.fileType.toUpperCase()})</span>
            </div>
            <div class="note-footer">
                <div class="note-price">
                    <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24" style="color: #fbbf24;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.25z"/></svg>
                    <span>${note.price.toLocaleString()} P</span>
                </div>
                ${isPurchased 
                    ? `<button class="btn btn-success" onclick="openDownloadModal('${note.id}')">자료 보기 / 다운로드</button>`
                    : `<button class="btn" onclick="requestPurchase('${note.id}')">자료 구매하기</button>`
                }
            </div>
        `;
        listContainer.appendChild(card);
    });
}

// 구매 요청
function requestPurchase(noteId) {
    if (!state.currentUser) {
        showToast("구매하려면 로그인이 필요합니다.", "error");
        openAuthModal("login");
        return;
    }

    const note = state.all_notes.find(n => n.id === noteId);
    if (!note) return;

    state.selectedNote = note;

    const modal = document.getElementById("purchaseModal");
    document.getElementById("modalNoteTitle").textContent = note.title;
    document.getElementById("modalNotePrice").textContent = note.price.toLocaleString();
    document.getElementById("modalUserPoint").textContent = state.currentUser.points.toLocaleString();

    modal.classList.add("active");
}

// 구매 확인 (포인트 결제 메커니즘)
function confirmPurchase() {
    const note = state.selectedNote;
    if (!note || !state.currentUser) return;

    if (state.currentUser.points >= note.price) {
        // 포인트 인출 및 구매 리스트 등록
        state.currentUser.points -= note.price;
        state.currentUser.purchased.push(note.id);
        
        saveUserData();
        updateAuthHeader();
        renderNotes();
        closeModal("purchaseModal");

        showToast("구매가 완료되었습니다!", "success");
        setTimeout(() => openDownloadModal(note.id), 400);
    } else {
        closeModal("purchaseModal");
        showToast("포인트가 부족합니다. 충전 페이지로 이동합니다.", "error");
        setTimeout(() => {
            openChargeModal();
        }, 800);
    }
}

// 다운로드/상세 보기창
function openDownloadModal(noteId) {
    if (!state.currentUser) {
        showToast("로그인이 필요합니다.", "error");
        openAuthModal("login");
        return;
    }

    const note = state.all_notes.find(n => n.id === noteId);
    if (!note) return;

    const modal = document.getElementById("downloadModal");
    document.getElementById("downloadNoteTitle").textContent = note.title;
    document.getElementById("downloadFileName").textContent = note.fileName;
    document.getElementById("downloadContent").textContent = note.fileData;

    modal.classList.add("active");
}

// 로그인/회원가입 모달 열기
function openAuthModal(mode = "login") {
    const modal = document.getElementById("authModal");
    modal.classList.add("active");
    switchAuthMode(mode);
}

function switchAuthMode(mode) {
    const loginForm = document.getElementById("loginFormContainer");
    const registerForm = document.getElementById("registerFormContainer");
    
    if (mode === "login") {
        loginForm.style.display = "block";
        registerForm.style.display = "none";
    } else {
        loginForm.style.display = "none";
        registerForm.style.display = "block";
    }
}

// 포인트 충전 모달
function openChargeModal() {
    if (!state.currentUser) {
        showToast("로그인이 필요합니다.", "error");
        openAuthModal("login");
        return;
    }
    const modal = document.getElementById("chargeModal");
    modal.classList.add("active");
}

function processCharge(amount) {
    if (!state.currentUser) return;
    
    state.currentUser.points += amount;
    saveUserData();
    updateAuthHeader();
    closeModal("chargeModal");
    showToast(`${amount.toLocaleString()} 포인트가 충전되었습니다!`, "success");
}

// 탭 전환
function switchTab(tabId) {
    if (tabId === "sell" && !state.currentUser) {
        showToast("판매 등록을 하려면 로그인이 필요합니다.", "error");
        openAuthModal("login");
        return;
    }
    if (tabId === "mypage" && !state.currentUser) {
        showToast("마이페이지를 확인하려면 로그인이 필요합니다.", "error");
        openAuthModal("login");
        return;
    }

    state.activeTab = tabId;
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.tab === tabId);
    });

    document.querySelectorAll(".view-panel").forEach(panel => {
        panel.classList.toggle("active", panel.id === `${tabId}View`);
    });

    if (tabId === "mypage") {
        renderMyPage();
    }
}

// 마이페이지 렌더링
function renderMyPage() {
    if (!state.currentUser) return;

    const uploadedList = document.getElementById("myUploadedList");
    const purchasedList = document.getElementById("myPurchasedList");
    
    // 업로드한 목록
    const myUploads = state.all_notes.filter(n => n.sellerId === state.currentUser.username);
    if (myUploads.length === 0) {
        uploadedList.innerHTML = `<p style="color: var(--text-secondary); font-size: 0.9rem;">등록한 자료가 없습니다.</p>`;
    } else {
        uploadedList.innerHTML = myUploads.map(note => `
            <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); padding: 0.75rem; border-radius: 10px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <div style="font-weight:600; font-size:0.95rem;">${escapeHtml(note.title)}</div>
                    <div style="font-size:0.8rem; color:var(--text-secondary);">${escapeHtml(note.subject)} • ${note.price} P</div>
                </div>
                <button class="btn btn-secondary" style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" onclick="openDownloadModal('${note.id}')">확인</button>
            </div>
        `).join("");
    }

    // 구매한 목록
    const myPurchased = state.all_notes.filter(n => state.currentUser.purchased.includes(n.id));
    if (myPurchased.length === 0) {
        purchasedList.innerHTML = `<p style="color: var(--text-secondary); font-size: 0.9rem;">구매한 자료가 없습니다.</p>`;
    } else {
        purchasedList.innerHTML = myPurchased.map(note => `
            <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); padding: 0.75rem; border-radius: 10px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <div style="font-weight:600; font-size:0.95rem;">${escapeHtml(note.title)}</div>
                    <div style="font-size:0.8rem; color:var(--text-secondary);">${escapeHtml(note.subject)}</div>
                </div>
                <button class="btn btn-success" style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" onclick="openDownloadModal('${note.id}')">보기</button>
            </div>
        `).join("");
    }
}

// 이벤트 리스너 등록
function setupEventListeners() {
    // 탭 버튼 클릭
    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            switchTab(btn.dataset.tab);
        });
    });

    // 실시간 검색 인풋 이벤트
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            state.searchTerm = e.target.value;
            renderNotes();
        });
    }

    // 업로드 폼 제출
    const uploadForm = document.getElementById("uploadForm");
    if (uploadForm) {
        uploadForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const univ = document.getElementById("univ").value;
            const dept = document.getElementById("dept").value;
            const subject = document.getElementById("subject").value;
            const week = document.getElementById("week").value;
            const title = document.getElementById("title").value;
            const price = document.getElementById("price").value;
            const noteFile = document.getElementById("noteFile");
            
            let fileName = "lecture_notes.pdf";
            let fileType = "pdf";
            let fileData = "직접 등록한 강의 필기 자료입니다.";

            if (noteFile.files && noteFile.files[0]) {
                const file = noteFile.files[0];
                fileName = file.name;
                const extension = file.name.split('.').pop().toLowerCase();
                if (['pdf', 'mp3', 'docx', 'txt', 'png', 'jpg'].includes(extension)) {
                    fileType = extension;
                }
            }

            upload_note(univ, dept, subject, week, title, price, fileName, fileData, fileType);
            uploadForm.reset();
        });
    }

    // 로그인 폼 제출
    const loginSubmit = document.getElementById("loginForm");
    if (loginSubmit) {
        loginSubmit.addEventListener("submit", (e) => {
            e.preventDefault();
            const userVal = document.getElementById("loginUser").value;
            const passVal = document.getElementById("loginPass").value;
            
            if (login(userVal, passVal)) {
                loginSubmit.reset();
                closeModal("authModal");
            }
        });
    }

    // 회원가입 폼 제출
    const regSubmit = document.getElementById("registerForm");
    if (regSubmit) {
        regSubmit.addEventListener("submit", (e) => {
            e.preventDefault();
            const userVal = document.getElementById("regUser").value;
            const passVal = document.getElementById("regPass").value;
            const nickVal = document.getElementById("regNick").value;
            
            if (register(userVal, passVal, nickVal)) {
                regSubmit.reset();
                switchAuthMode("login");
            }
        });
    }
}

// 모달 닫기 유틸리티
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove("active");
}

// 토스트 얼럿 유틸리티
function showToast(message, type = "success") {
    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.textContent = message;
    toast.className = `toast-container active toast-${type}`;

    setTimeout(() => {
        toast.classList.remove("active");
    }, 2500);
}

// HTML 이스케이프 유틸리티
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// 초기화 호출
window.addEventListener("DOMContentLoaded", init);
