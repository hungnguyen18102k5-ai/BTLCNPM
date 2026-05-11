const ProductView = {
    renderUserGrid: (list) => {
        const container = document.getElementById('product-grid');
        if (!container) return;
        container.innerHTML = list.map(p => {
            const data = encodeURIComponent(JSON.stringify(p));
            return `
            <div class="bg-white p-4 rounded-[2rem] border shadow-sm text-black text-center group">
                <div class="cursor-pointer" onclick="showProductDetail('${data}')">
                    <img src="${p.img}" class="w-full h-24 object-contain mb-2 group-hover:scale-110 transition-all">
                    <h3 class="text-[9px] font-bold uppercase truncate text-slate-400">${p.name}</h3>
                    <p class="text-blue-700 font-black text-xs mb-2">${parseInt(p.price).toLocaleString()}đ</p>
                </div>
                <button onclick="CartService.add(${JSON.stringify(p).replace(/"/g, '&quot;')})" class="w-full bg-blue-600 text-white py-2 rounded-xl text-[8px] font-bold">MUA</button>
            </div>`;
        }).join('');
    },
    renderAdminList: (list) => {
        const container = document.getElementById('admin-product-list');
        if (!container) return;
        container.innerHTML = list.map(p => {
            const data = encodeURIComponent(JSON.stringify(p));
            return `
            <div class="flex justify-between items-center p-2 bg-slate-50 border rounded-xl mb-1 text-[9px] text-black">
                <span>${p.name}</span>
                <div class="flex gap-2">
                    <button onclick="onEditP('${data}')" class="text-blue-600 font-bold uppercase">Sửa</button>
                    <button onclick="ProductService.remove('${p.fbKey}')" class="text-red-500 font-bold uppercase">Xóa</button>
                </div>
            </div>`;
        }).join('') || 'Trống';
    }
};