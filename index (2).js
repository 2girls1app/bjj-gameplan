// auth.js - Handles LocalStorage Authentication and Data Persistence

const USERS_KEY = 'bjj_users';
const CURRENT_USER_KEY = 'bjj_current_user';
const GYMS_KEY = 'bjj_gyms';
const REMEMBER_KEY = 'bjj_remember_me_user';

// Initialize storage if empty
if (!localStorage.getItem(USERS_KEY)) {
    localStorage.setItem(USERS_KEY, JSON.stringify([]));
}
if (!localStorage.getItem(GYMS_KEY)) {
    localStorage.setItem(GYMS_KEY, JSON.stringify([]));
}

const AuthManager = {
    getUsers: () => JSON.parse(localStorage.getItem(USERS_KEY) || '[]'),

    getGyms: () => JSON.parse(localStorage.getItem(GYMS_KEY) || '[]'),

    getCurrentUser: () => JSON.parse(localStorage.getItem(CURRENT_USER_KEY)),

    register: (username, password, role) => {
        const users = AuthManager.getUsers();
        if (users.find(u => u.username === username)) {
            return { success: false, error: 'Username already exists' };
        }

        const newUser = {
            id: 'user_' + Date.now(),
            username,
            password, // In a real app, this would be hashed
            role, // 'owner' or 'member'
            gymId: null, // Assigned later if member, or creates one if owner
            gameplans: []
        };

        if (role === 'owner') {
            const newGym = {
                id: 'gym_' + Date.now(),
                name: `${username}'s Gym`,
                ownerId: newUser.id,
                members: []
            };
            const gyms = AuthManager.getGyms();
            gyms.push(newGym);
            localStorage.setItem(GYMS_KEY, JSON.stringify(gyms));
            newUser.gymId = newGym.id;
        }

        users.push(newUser);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));

        // Auto login
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser));
        return { success: true, user: newUser };
    },

    login: (username, password, rememberMe) => {
        const users = AuthManager.getUsers();
        const user = users.find(u => u.username === username && u.password === password);

        if (user) {
            localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
            if (rememberMe) {
                localStorage.setItem(REMEMBER_KEY, username);
                localStorage.setItem('bjj_persist_login', 'true');
            } else {
                localStorage.removeItem(REMEMBER_KEY);
                localStorage.removeItem('bjj_persist_login');
            }
            return { success: true, user };
        }
        return { success: false, error: 'Invalid username or password' };
    },

    logout: () => {
        localStorage.removeItem(CURRENT_USER_KEY);
        localStorage.removeItem('bjj_persist_login');
    },

    checkAutoLogin: () => {
        const currentUser = localStorage.getItem(CURRENT_USER_KEY);
        const persist = localStorage.getItem('bjj_persist_login');
        if (currentUser && persist === 'true') {
            return JSON.parse(currentUser);
        }
        return null;
    },

    overridePassword: (username, newPassword) => {
        const users = AuthManager.getUsers();
        const userIdx = users.findIndex(u => u.username === username);
        if (userIdx !== -1) {
            users[userIdx].password = newPassword;
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
            return { success: true };
        }
        return { success: false, error: 'Username not found in the database.' };
    },

    updateGymName: (gymId, newName) => {
        const gyms = AuthManager.getGyms();
        const idx = gyms.findIndex(g => g.id === gymId);
        if (idx !== -1) {
            gyms[idx].name = newName;
            localStorage.setItem(GYMS_KEY, JSON.stringify(gyms));
            return { success: true };
        }
        return { success: false };
    },

    addMemberToGym: (gymId, memberUsername) => {
        const users = AuthManager.getUsers();
        const gyms = AuthManager.getGyms();

        const memberIdx = users.findIndex(u => u.username === memberUsername && u.role === 'member');
        const gymIdx = gyms.findIndex(g => g.id === gymId);

        if (memberIdx === -1) return { success: false, error: 'Member username not found' };
        if (gymIdx === -1) return { success: false, error: 'Gym not found' };

        // Update user
        users[memberIdx].gymId = gymId;
        localStorage.setItem(USERS_KEY, JSON.stringify(users));

        // Update gym
        if (!gyms[gymIdx].members.includes(users[memberIdx].id)) {
            gyms[gymIdx].members.push(users[memberIdx].id);
            localStorage.setItem(GYMS_KEY, JSON.stringify(gyms));
        }

        return { success: true };
    },

    createSubCoach: (gymId, username, password) => {
        const users = AuthManager.getUsers();
        if (users.find(u => u.username === username)) {
            return { success: false, error: 'Username already exists. Have them register normally, or pick a different username.' };
        }

        const newUser = {
            id: 'user_' + Date.now(),
            username,
            password,
            role: 'subcoach',
            gymId: gymId,
            gameplans: []
        };

        const gyms = AuthManager.getGyms();
        const gymIdx = gyms.findIndex(g => g.id === gymId);

        if (gymIdx === -1) return { success: false, error: 'Gym not found' };

        // Save User
        users.push(newUser);
        localStorage.setItem(USERS_KEY, JSON.stringify(users));

        // Save to Gym members (we use members array for both students and subcoaches, differentiating by role later)
        gyms[gymIdx].members.push(newUser.id);
        localStorage.setItem(GYMS_KEY, JSON.stringify(gyms));

        return { success: true, user: newUser };
    },

    getGymDetails: (gymId) => {
        const gyms = AuthManager.getGyms();
        const users = AuthManager.getUsers();
        const gym = gyms.find(g => g.id === gymId);
        if (!gym) return null;

        const memberDetails = gym.members.map(memberId => {
            const u = users.find(user => user.id === memberId);
            return u ? { id: u.id, username: u.username, role: u.role } : null;
        }).filter(m => m !== null);

        return { ...gym, membersList: memberDetails };
    }
};
