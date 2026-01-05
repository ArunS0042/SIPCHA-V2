import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
	apiKey: "AIzaSyAxNcoGzlZdBCFSQKLUJZ3sz6dqtx9fOKg",
	authDomain: "nd-sipcha-ff9c7.firebaseapp.com",
	databaseURL: "https://nd-sipcha-ff9c7-default-rtdb.firebaseio.com",
	projectId: "nd-sipcha-ff9c7",
	storageBucket: "nd-sipcha-ff9c7.firebasestorage.app",
	messagingSenderId: "433156708736",
	appId: "1:433156708736:web:e7ffb42fabd05a0d9ec965",
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const db = getDatabase(app);

/*
NEXT_PUBLIC_FIREBASE_API_KEY="AIzaSyAxNcoGzlZdBCFSQKLUJZ3sz6dqtx9fOKg"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="nd-sipcha-ff9c7.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="nd-sipcha-ff9c7"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="nd-sipcha-ff9c7.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="433156708736"
NEXT_PUBLIC_FIREBASE_APP_ID="1:433156708736:web:e7ffb42fabd05a0d9ec965"
*/
