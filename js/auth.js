// --- ĐĂNG KÝ (Lưu lên Firebase thay vì LocalStorage) ---
function authRegister() {
    const name = document.getElementById('reg-name').value.trim();
    const u = document.getElementById('reg-u').value.trim();
    const p = document.getElementById('reg-p').value.trim();
    const role = document.getElementById('reg-role').value;

    if (!name || !u || !p) return alert("Vui lòng nhập đầy đủ thông tin!");

    // Kiểm tra tài khoản đã tồn tại trên Firebase chưa
    database.ref('users').once('value', (snapshot) => {
        const usersData = snapshot.val();
        if (usersData && Object.values(usersData).some(user => user.u === u)) {
            return alert("Tài khoản này đã tồn tại trên hệ thống!");
        }

        // Đẩy dữ liệu lên Firebase
        database.ref('users').push({ name, u, p, role }).then(() => {
            alert("Đăng ký thành công! Bạn có thể đăng nhập ở bất cứ trình duyệt nào.");
            closeModal('register-modal');
            showModal('login-modal');
        });
    });
}

// --- ĐĂNG NHẬP (Lấy dữ liệu từ Firebase) ---
// Cập nhật hàm authLogin trong auth.js
function authLogin() {
    const u = document.getElementById('login-u').value.trim();
    const p = document.getElementById('login-p').value.trim();
    
    // 1. Kiểm tra tài khoản ADMIN cấp cao nhất
    if (u === 'admin' && p === 'admin') {
        localStorage.setItem('user', JSON.stringify({ name: "Quản trị viên", role: "admin", u: "admin" }));
        location.reload(); return;
    }

    // 2. Danh sách tài khoản NHÂN VIÊN được cấp trực tiếp
    const assignedStaff = [
        { u: "staff01", p: "123456", name: "Nhân viên 01", role: "staff" },
        { u: "staff02", p: "123456", name: "Nhân viên 02", role: "staff" }
    ];

    const staffFound = assignedStaff.find(s => s.u === u && s.p === p);
    if (staffFound) {
        localStorage.setItem('user', JSON.stringify(staffFound));
        location.reload(); return;
    }

    // 3. Nếu không khớp nhân viên, kiểm tra khách hàng trên Firebase
    database.ref('users').once('value', (snapshot) => {
        const usersData = snapshot.val();
        let found = null;
        if (usersData) {
            found = Object.values(usersData).find(x => x.u === u && x.p === p);
        }

        if (found) {
            localStorage.setItem('user', JSON.stringify(found));
            location.reload();
        } else {
            alert("Tài khoản hoặc mật khẩu không chính xác!");
        }
    });
}

// --- QUÊN MẬT KHẨU (Firebase) ---
function handleForgotPassword() {
    const u = document.getElementById('forgot-u').value.trim();
    const name = document.getElementById('forgot-name').value.trim();
    const newP = document.getElementById('forgot-new-p').value.trim();

    database.ref('users').once('value', (snapshot) => {
        const usersData = snapshot.val();
        if (!usersData) return alert("Không tìm thấy dữ liệu!");

        const entry = Object.entries(usersData).find(([key, val]) => val.u === u && val.name === name);
        if (entry) {
            database.ref(`users/${entry[0]}`).update({ p: newP }).then(() => {
                alert("Đổi mật khẩu thành công!");
                closeModal('forgot-modal');
                showModal('login-modal');
            });
        } else {
            alert("Thông tin không chính xác!");
        }
    });
}

// --- QUẢN LÝ THÀNH VIÊN (CHỈ GIỮ LẠI MỘT BẢN) ---
const AdminAccountService = {
    renderUserList: () => {
        const listEl = document.getElementById('admin-user-list');
        if (!listEl) return;
        database.ref('users').on('value', (snapshot) => {
            const usersData = snapshot.val();
            if (!usersData) {
                listEl.innerHTML = '<p class="col-span-2 text-center text-slate-400">Trống</p>';
                return;
            }
            listEl.innerHTML = Object.keys(usersData).map(key => {
                const user = usersData[key];
                return `
                    <div class="flex justify-between items-center p-4 bg-white border rounded-2xl shadow-sm">
                        <div>
                            <p class="font-black text-blue-800 text-[10px] uppercase">${user.name}</p>
                            <p class="text-[8px] text-slate-500">TK: ${user.u} | Role: ${user.role}</p>
                        </div>
                        <button onclick="AdminAccountService.deleteUser('${key}')" class="bg-red-100 text-red-600 px-3 py-1 rounded-lg text-[8px] font-bold">XÓA</button>
                    </div>`;
            }).join('');
        });
    },
    deleteUser: (key) => {
        if (confirm("Xóa tài khoản này?")) {
            database.ref(`users/${key}`).remove().then(() => alert("Đã xóa!"));
        }
    }
};