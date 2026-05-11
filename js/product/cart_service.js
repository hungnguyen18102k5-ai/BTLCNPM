const CartService = {
    cart: [],
    add: (p) => {
        if(!localStorage.getItem('user')) return alert("Vui lòng đăng nhập!");
        const idx = CartService.cart.findIndex(i => i.fbKey === p.fbKey);
        if (idx > -1) CartService.cart[idx].qty += 1;
        else CartService.cart.push({ ...p, qty: 1 });
        CartService.render();
        alert(`Đã thêm vào giỏ!`); 
    },
    updateQty: (index, change) => {
        CartService.cart[index].qty += change;
        if (CartService.cart[index].qty <= 0) CartService.cart.splice(index, 1);
        CartService.render();
    },
    // Ghi đè hàm render trong cart_service.js
    render: () => {
        const listEl = document.getElementById('cart-items-list');
        if (!listEl) return; 

        let total = 0;
        listEl.innerHTML = CartService.cart.map((item, index) => {
            total += item.price * item.qty;
            return `
                <div class="flex justify-between items-center bg-slate-50 p-2 rounded-xl border text-[10px]">
                    <div class="flex items-center gap-2">
                        <img src="${item.img}" class="w-8 h-8 object-contain">
                        <p class="font-bold uppercase">${item.name}</p>
                    </div>
                    <div class="flex items-center gap-2">
                        <button onclick="CartService.updateQty(${index},-1)" class="px-1 border rounded">-</button>
                        <span>${item.qty}</span>
                        <button onclick="CartService.updateQty(${index},1)" class="px-1 border rounded">+</button>
                    </div>
                </div>`;
        }).join('') || '<p class="text-center italic py-4">Giỏ hàng trống</p>';
    
    // Cập nhật cả 2 ID để tránh lỗi ReferenceError
        if (document.getElementById('cart-temp-total')) {
            document.getElementById('cart-temp-total').innerText = total.toLocaleString() + "đ";
        }
        if (document.getElementById('cart-total-price')) {
            document.getElementById('cart-total-price').innerText = total.toLocaleString() + "đ";
        }
        document.getElementById('cart-count').innerText = CartService.cart.reduce((s, i) => s + i.qty, 0);
    }
};