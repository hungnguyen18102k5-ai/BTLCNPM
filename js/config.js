// Cấu hình Firebase cá nhân của bạn
const firebaseConfig = {
    apiKey: "AIzaSy...",
    authDomain: "pharma-nhom-06.firebaseapp.com",
    databaseURL: "https://quan-ly-nha-thuoc-9881d-default-rtdb.asia-southeast1.firebasedatabase.app/",
    projectId: "pharma-nhom-06",
    storageBucket: "pharma-nhom-06.appspot.com",
    messagingSenderId: "...",
    appId: "..."
};

// Khởi tạo Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();