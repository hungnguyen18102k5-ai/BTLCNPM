const ChatService = {
    listen: () => {
        const user = JSON.parse(localStorage.getItem('user'));
        if (!user) return;
        if (user.role === 'admin' || user.role === 'staff') {
            document.getElementById('admin-chat-rooms')?.classList.remove('hidden');
            ChatService.loadChatRooms();
        } else {
            ChatService.joinRoom(user.u, user.name);
        }
    },

    loadChatRooms: () => {
        database.ref('chats').on('value', snap => {
            const rooms = snap.val() ? Object.keys(snap.val()) : [];
            const roomListEl = document.getElementById('admin-chat-rooms');
            if (!roomListEl) return;
            roomListEl.innerHTML = rooms.map(roomU => `
                <button onclick="ChatService.joinRoom('${roomU}')" 
                    class="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-[8px] font-bold border border-blue-300">
                    Khách: ${roomU}
                </button>
            `).join('') || '<span class="text-[8px] italic text-gray-400">Trống</span>';
        });
    },

    joinRoom: (roomU) => {
        const currentUser = JSON.parse(localStorage.getItem('user'));
        localStorage.setItem('current_chat_room', roomU); 

        database.ref(`chats/${roomU}`).on('value', snap => {
            const messages = snap.val() ? Object.values(snap.val()) : [];
            const content = document.getElementById('chat-content');
            if (!content) return;
            content.innerHTML = messages.map(m => `
                <div class="flex flex-col ${m.senderU === currentUser.u ? 'items-end' : 'items-start'} mb-2">
                    <span class="text-[7px] text-gray-400 mb-1">${m.senderName}</span>
                    <p class="p-2 rounded-2xl text-[10px] max-w-[80%] ${m.senderU === currentUser.u ? 'bg-blue-600 text-white' : 'bg-white border text-black'}">
                        ${m.text}
                    </p>
                </div>
            `).join('');
            content.scrollTop = content.scrollHeight;
        });
    },

    // MỚI: Hàm xóa lịch sử trò chuyện
    deleteChatHistory: () => {
        const roomU = localStorage.getItem('current_chat_room');
        if (!roomU) return alert("Hãy chọn cuộc trò chuyện để xóa!");

        if (confirm("Bạn có chắc muốn xóa vĩnh viễn lịch sử này?")) {
            database.ref(`chats/${roomU}`).remove().then(() => {
                alert("Đã xóa lịch sử chat!");
            });
        }
    }
};

function sendChatMessage() {
    const user = JSON.parse(localStorage.getItem('user'));
    const input = document.getElementById('chat-input');
    const roomU = localStorage.getItem('current_chat_room');
    if (!user || !input.value.trim() || !roomU) return;

    database.ref(`chats/${roomU}`).push({
        senderName: user.name, senderU: user.u, text: input.value.trim(), time: Date.now()
    });
    input.value = '';
}