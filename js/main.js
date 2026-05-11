let currentFilterDate = "";

window.onload = () => {
    // 1. Khởi tạo dữ liệu sản phẩm từ Firebase
    if (typeof ProductService !== 'undefined') {
        ProductService.subscribe(data => {
            if (typeof ProductView !== 'undefined') {
                ProductView.renderUserGrid(data);
                ProductView.renderAdminList(data);
            }
        });
    }

    // 2. Kiểm tra trạng thái đăng nhập và phân quyền
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.u) { // Sử dụng user.u làm định danh duy nhất
        document.getElementById('auth-section')?.classList.add('hidden');
        document.getElementById('user-profile')?.classList.remove('hidden');
        document.getElementById('display-name').innerText = user.name;
        document.getElementById('role-badge').innerText = user.role.toUpperCase();
        
        // Theo dõi đơn hàng thời gian thực
        ProductService.subscribeOrders((orders) => {
            // Hiển thị Panel quản lý cho Admin/Nhân viên
            if (user.role === 'admin' || user.role === 'staff') {
                document.getElementById('management-panel')?.classList.remove('hidden');
                renderAdminOrders(orders);
            }
            // Tiện ích riêng cho Admin
            if (user.role === 'admin') {
                document.getElementById('admin-dashboard')?.classList.remove('hidden');
                document.getElementById('admin-user-management')?.classList.remove('hidden');
                updateAdminStats(orders);

                if (typeof AdminAccountService !== 'undefined') {
                    AdminAccountService.renderUserList();
                }
            }
            // Lọc và hiển thị đơn hàng CÁ NHÂN (Sửa lỗi xem đơn người khác)
            renderUserOrders(orders, user.u);
        });
    }
    // Kích hoạt lắng nghe Chat nếu người dùng đã đăng nhập
    if (typeof ChatService !== 'undefined' && user) ChatService.listen();
};

// Hàm xử lý khi người dùng chọn ngày
function filterOrdersByDate() {
    const dateInput = document.getElementById('admin-filter-date').value;
    if (!dateInput) return;

    // Chuyển định dạng YYYY-MM-DD từ input sang DD/MM/YYYY để khớp với Firebase
    const [y, m, d] = dateInput.split('-');
    currentFilterDate = `${parseInt(m)}/${parseInt(d)}/${y}`; // Ví dụ: 10/5/2026
    
    // Gọi lại subscribe để cập nhật danh sách
    ProductService.subscribeOrders(renderAdminOrders);
}

// Hàm reset để xem lại tất cả đơn hàng
function resetOrderFilter() {
    currentFilterDate = "";
    document.getElementById('admin-filter-date').value = "";
    ProductService.subscribeOrders(renderAdminOrders);
}

// --- HÀM THỐNG KÊ DOANH THU (Admin) ---
function updateAdminStats(orders) {
    const total = orders
        .filter(o => o.status === 'Đã duyệt')
        .reduce((s, o) => s + (o.total || 0), 0);
    const el = document.getElementById('total-revenue');
    if (el) el.innerText = total.toLocaleString() + "đ";
}

// --- ĐIỀU HƯỚNG GIỎ HÀNG 2 BƯỚC ---
function openCart() {
    const title = document.getElementById('cart-title');
    const step1 = document.getElementById('cart-step-1');
    const step2 = document.getElementById('cart-step-2');

    if (title) title.innerText = "Giỏ hàng của bạn";
    if (step1) step1.classList.remove('hidden');
    if (step2) step2.classList.add('hidden');

    showModal('cart-modal');
    if (typeof CartService !== 'undefined') CartService.render();
}

function goToCheckoutStep() {
    if (CartService.cart.length === 0) return alert("Giỏ hàng đang trống!");
    
    document.getElementById('cart-title').innerText = "Thông tin giao hàng";
    document.getElementById('cart-step-1').classList.add('hidden');
    document.getElementById('cart-step-2').classList.remove('hidden');
    
    const total = CartService.cart.reduce((s, i) => s + (i.price * i.qty), 0);
    const totalEl = document.getElementById('cart-total-price');
    if (totalEl) totalEl.innerText = total.toLocaleString() + "đ";
}

function backToCartStep() {
    document.getElementById('cart-title').innerText = "Giỏ hàng của bạn";
    document.getElementById('cart-step-1').classList.remove('hidden');
    document.getElementById('cart-step-2').classList.add('hidden');
}

// --- THANH TOÁN (Lưu kèm Username để bảo mật đơn hàng) ---
function checkout() {
    const user = JSON.parse(localStorage.getItem('user'));
    const receiver = document.getElementById('order-receiver')?.value.trim();
    const phone = document.getElementById('order-phone')?.value.trim();
    const addr = document.getElementById('order-address')?.value.trim();
    const note = document.getElementById('order-note')?.value.trim();

    if (!receiver || !phone || !addr) return alert("Vui lòng điền đủ thông tin giao hàng!");

    const orderData = {
        customer: user ? user.name : "Khách vãng lai",
        customerU: user ? user.u : "guest", // Lưu ID duy nhất để lọc lịch sử đơn
        receiverName: receiver,
        phone: phone,
        address: addr,
        note: note,
        payment: document.querySelector('input[name="payment-method"]:checked')?.value || "Tiền mặt",
        items: CartService.cart,
        total: CartService.cart.reduce((s, i) => s + (i.price * i.qty), 0),
        date: new Date().toLocaleString(),
        status: "Chờ duyệt"
    };

    ProductService.createOrder(orderData).then(() => {
        alert("Đặt hàng thành công!");
        CartService.cart = [];
        CartService.render();
        backToCartStep(); // Reset về bước 1
        closeModal('cart-modal');
    });
}

// --- QUẢN LÝ SẢN PHẨM & ẢNH ---
function previewImage(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('p-preview');
            if (preview) {
                preview.src = e.target.result;
                preview.classList.remove('hidden');
            }
            document.getElementById('p-img-base64').value = e.target.result;
        };
        reader.readAsDataURL(input.files[0]);
    }
}

function onEditP(encodedData) {
    const p = JSON.parse(decodeURIComponent(encodedData));
    document.getElementById('p-id').value = p.fbKey;
    document.getElementById('p-name').value = p.name;
    document.getElementById('p-price').value = p.price;
    document.getElementById('p-desc').value = p.desc || "";
    document.getElementById('p-img-base64').value = p.img;
    const preview = document.getElementById('p-preview');
    if (preview) {
        preview.src = p.img;
        preview.classList.remove('hidden');
    }
    document.getElementById('modal-product-title').innerText = "Cập nhật sản phẩm";
    showModal('product-modal');
}

function onAddP() {
    document.getElementById('p-id').value = "";
    document.getElementById('p-name').value = "";
    document.getElementById('p-price').value = "";
    document.getElementById('p-desc').value = "";
    document.getElementById('p-img-base64').value = "";
    document.getElementById('p-preview').classList.add('hidden');
    document.getElementById('p-file').value = "";
    document.getElementById('modal-product-title').innerText = "Thêm thuốc mới";
    showModal('product-modal');
}

function saveProduct() {
    const id = document.getElementById('p-id').value;
    const imgData = document.getElementById('p-img-base64').value;
    const p = {
        name: document.getElementById('p-name').value.trim(),
        price: parseInt(document.getElementById('p-price').value),
        img: imgData,
        desc: document.getElementById('p-desc').value.trim()
    };
    if (!p.name || isNaN(p.price) || !p.img) return alert("Nhập đủ thông tin và chọn hình ảnh!");
    ProductService.save(id || null, p).then(() => {
        alert("Lưu dữ liệu thành công!");
        closeModal('product-modal');
    });
}

// --- XEM CHI TIẾT ---
function showProductDetail(encodedData) {
    const p = JSON.parse(decodeURIComponent(encodedData));
    document.getElementById('detail-img').src = p.img;
    document.getElementById('detail-name').innerText = p.name;
    document.getElementById('detail-price').innerText = parseInt(p.price).toLocaleString() + "đ";
    document.getElementById('detail-desc').innerText = p.desc || "Sản phẩm dược chính hãng tại Pharma 06.";
    document.getElementById('detail-add-btn').onclick = () => { CartService.add(p); closeModal('detail-modal'); };
    showModal('detail-modal');
}

// Cập nhật hàm renderAdminOrders trong main.js
function renderAdminOrders(orders) {
    const list = document.getElementById('admin-orders-list');
    if (!list) return;

    let filteredOrders = orders.filter(o => o.receiverName && o.items);

    if (currentFilterDate) {
        filteredOrders = filteredOrders.filter(o => o.date.startsWith(currentFilterDate));
    }

    // Tạo bản sao và đảo ngược mảng để đơn mới nhất lên đầu
const displayOrders = [...filteredOrders].reverse();

// SỬA: Sử dụng displayOrders thay vì filteredOrders để map dữ liệu
list.innerHTML = displayOrders.map(o => `
    <div class="bg-white p-6 border-2 border-slate-50 rounded-3xl flex justify-between items-center text-[10px] mb-2 shadow-sm text-black hover:shadow-md transition-all">
        <div class="flex-1">
            <div class="flex items-center gap-2 mb-1">
                <span class="bg-blue-100 text-blue-700 px-3 py-0.5 rounded-full font-black uppercase italic">${o.date}</span>
                <span class="font-bold text-[10px] ${o.status === 'Chờ duyệt' ? 'text-orange-500' : 'text-green-500'} uppercase tracking-tighter">
                    [${o.status}]
                </span>
            </div>
            <p class="font-black text-slate-800 uppercase text-sm mt-1">${o.receiverName} - ${o.phone}</p>
            <p class="text-slate-500 italic mt-1 text-[9px]">📍 ${o.address}</p>
            <p class="font-bold text-red-500 mt-2 text-[11px]">TỔNG: ${o.total.toLocaleString()}đ</p>
        </div>
        <div class="flex gap-2">
            ${o.status === 'Chờ duyệt' ? `
                <button onclick="ProductService.updateOrderStatus('${o.orderKey}', 'Đã duyệt')" 
                        class="bg-green-500 text-white px-4 py-2 rounded-xl font-bold uppercase hover:bg-green-600 active:scale-95 transition-all">
                    Duyệt
                </button>
                <button onclick="ProductService.updateOrderStatus('${o.orderKey}', 'Đã hủy')" 
                        class="bg-red-500 text-white px-4 py-2 rounded-xl font-bold uppercase hover:bg-red-600 active:scale-95 transition-all">
                    Hủy
                </button>
            ` : `
                <span class="uppercase font-black text-slate-300 italic tracking-widest px-4 py-2 bg-slate-50 rounded-xl border border-dashed">
                    Hoàn tất
                </span>
            `}
        </div>
    </div>`).join('') || `
    <div class="text-center py-20 opacity-30">
        <p class="italic text-slate-400 uppercase font-black tracking-[0.2em]">
            Không có đơn hàng ngày ${currentFilterDate || 'này'}
        </p>
    </div>`;
}

// --- LỊCH SỬ ĐƠN HÀNG (Người dùng) ---
function renderUserOrders(orders, userU) {
    const list = document.getElementById('my-orders-list');
    if (!list) return;

    // Lọc đơn hàng dựa trên tên đăng nhập duy nhất (customerU)
    const myOrders = orders.filter(o => o.customerU === userU); 

    list.innerHTML = myOrders.map(o => `
        <div class="bg-slate-50 p-3 border rounded-xl flex justify-between text-[10px] mb-2 text-black shadow-sm">
            <div>
                <b class="text-blue-700">${o.date}</b>
                <p class="font-bold">${o.total.toLocaleString()}đ - <span class="text-orange-600">${o.status}</span></p>
                <p class="text-[8px] text-slate-400">Người nhận: ${o.receiverName}</p>
            </div>
            ${o.status === 'Chờ duyệt' ? 
                `<button onclick="ProductService.updateOrderStatus('${o.orderKey}', 'Khách hủy')" class="text-red-500 underline font-bold">Hủy đơn</button>` 
                : ''}
        </div>`).join('') || '<p class="text-center italic py-4 text-slate-400">Bạn chưa có đơn hàng nào.</p>';
}

// --- CHỨC NĂNG BMI ---
function calcBMI() {
    const weightInput = document.getElementById('bmi-weight');
    const heightInput = document.getElementById('bmi-height');
    const resultArea = document.getElementById('bmi-result-area');
    if (weightInput) weightInput.value = "";
    if (heightInput) heightInput.value = "";
    if (resultArea) resultArea.classList.add('hidden');
    showModal('bmi-modal');
}

function executeBMI() {
    const w = parseFloat(document.getElementById('bmi-weight').value);
    const h = parseFloat(document.getElementById('bmi-height').value) / 100;
    if (!w || !h || w <= 0 || h <= 0) return alert("Vui lòng nhập thông số hợp lệ!");

    const bmi = (w / (h * h)).toFixed(1);
    document.getElementById('bmi-score').innerText = bmi;
    document.getElementById('bmi-result-area').classList.remove('hidden');

    let status = ""; let colorClass = "";
    if (bmi < 18.5) { status = "Cân nặng thấp (Gầy)"; colorClass = "bg-blue-500"; }
    else if (bmi < 24.9) { status = "Bình thường (Khỏe mạnh)"; colorClass = "bg-green-500"; }
    else if (bmi < 29.9) { status = "Tiền béo phì"; colorClass = "bg-yellow-500"; }
    else { status = "Béo phì"; colorClass = "bg-red-500"; }

    const badge = document.getElementById('bmi-status-badge');
    if (badge) {
        badge.innerText = status;
        badge.className = `px-4 py-1 rounded-full text-white text-[10px] font-bold ${colorClass}`;
    }
}

// --- PHỤ TRỢ ---
function showModal(id) { document.getElementById(id)?.classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id)?.classList.add('hidden'); }
function toggleChat() { 
    const box = document.getElementById('chat-box');
    if (box) {
        box.classList.toggle('hidden');
        if (!box.classList.contains('hidden') && typeof ChatService !== 'undefined') ChatService.listen();
    }
}
function toggleMyOrders() { document.getElementById('my-orders-section')?.classList.toggle('hidden'); }
function logout() { 
    if (confirm("Bạn muốn đăng xuất khỏi hệ thống?")) {
        localStorage.removeItem('user'); 
        location.reload(); 
    }
}