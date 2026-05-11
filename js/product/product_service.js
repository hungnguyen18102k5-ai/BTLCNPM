const ProductService = {
    subscribe: (cb) => {
        database.ref('products').on('value', s => {
            const d = s.val();
            cb(d ? Object.keys(d).map(k => ({ fbKey: k, ...d[k] })) : []);
        });
    },
    save: (id, p) => id ? database.ref('products/' + id).set(p) : database.ref('products').push(p),
    remove: (id) => database.ref('products/' + id).remove(),

    createOrder: (o) => database.ref('orders').push({ ...o, status: 'Chờ duyệt', time: Date.now() }),
    subscribeOrders: (cb) => {
        database.ref('orders').on('value', s => {
            const d = s.val();
            cb(d ? Object.keys(d).map(k => ({ orderKey: k, ...d[k] })) : []);
        });
    },
    updateOrderStatus: (key, status) => database.ref(`orders/${key}`).update({ status })
};