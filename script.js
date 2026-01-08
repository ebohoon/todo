// Firebase SDK import
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { 
    getDatabase, 
    ref, 
    push, 
    set, 
    onValue, 
    remove, 
    update 
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

// Firebase 설정
const firebaseConfig = {
    apiKey: "AIzaSyDo4WhCdpJPyLojIq5zEqxb6BSafd8WBG4",
    authDomain: "todo-bh-2890c.firebaseapp.com",
    projectId: "todo-bh-2890c",
    storageBucket: "todo-bh-2890c.firebasestorage.app",
    messagingSenderId: "146181321012",
    appId: "1:146181321012:web:62f41590544447b1fcb561",
    databaseURL: "https://todo-bh-2890c-default-rtdb.firebaseio.com/"
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// 할일 데이터 저장소
let todos = [];
let currentFilter = 'all';

// DOM 요소
const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const todoCount = document.getElementById('todoCount');
const clearCompletedBtn = document.getElementById('clearCompleted');
const filterBtns = document.querySelectorAll('.filter-btn');

// Realtime Database에서 할일 불러오기 (실시간 업데이트)
function loadTodos() {
    const todosRef = ref(db, 'todos');
    
    // 실시간 리스너 설정
    onValue(todosRef, (snapshot) => {
        todos = [];
        const data = snapshot.val();
        
        if (data) {
            // Realtime Database는 객체 형태로 데이터를 저장하므로 변환 필요
            Object.keys(data).forEach((key) => {
                todos.push({
                    id: key,
                    ...data[key]
                });
            });
            
            // 생성일 기준으로 정렬 (최신순)
            todos.sort((a, b) => {
                const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
                const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
                return dateB - dateA;
            });
        }
        
        renderTodos();
    }, (error) => {
        console.error('할일 불러오기 실패:', error);
        alert('할일을 불러오는 중 오류가 발생했습니다: ' + error.message);
    });
}

// Realtime Database에 할일 저장하기 (더 이상 필요 없음 - loadTodos의 onValue가 자동 업데이트)
function saveTodos() {
    renderTodos();
}

// 할일 추가 (Realtime Database 사용)
async function addTodo() {
    const text = todoInput.value.trim();
    if (text === '') {
        alert('할일을 입력해주세요!');
        return;
    }
    
    try {
        const newTodo = {
            text: text,
            completed: false,
            createdAt: new Date().toISOString() // ISO 문자열로 저장
        };
        
        // Realtime Database에 새 항목 추가 (push는 자동으로 고유 ID 생성)
        const todosRef = ref(db, 'todos');
        await push(todosRef, newTodo);
        
        console.log('✅ 할일 추가 성공');
        todoInput.value = '';
    } catch (error) {
        console.error('❌ 할일 추가 실패:', error);
        alert('할일을 추가하는 중 오류가 발생했습니다: ' + error.message);
    }
}

// 할일 삭제 (Realtime Database 사용)
async function deleteTodo(id) {
    if (confirm('정말 삭제하시겠습니까?')) {
        try {
            const todoRef = ref(db, `todos/${id}`);
            await remove(todoRef);
            console.log('✅ 할일 삭제 성공:', id);
        } catch (error) {
            console.error('❌ 할일 삭제 실패:', error);
            alert('할일을 삭제하는 중 오류가 발생했습니다: ' + error.message);
        }
    }
}

// 할일 완료 상태 토글 (Realtime Database 사용)
async function toggleTodo(id) {
    try {
        const todo = todos.find(t => t.id === id);
        if (!todo) return;
        
        const todoRef = ref(db, `todos/${id}`);
        await update(todoRef, {
            completed: !todo.completed
        });
        console.log('✅ 할일 상태 변경 성공:', id);
    } catch (error) {
        console.error('❌ 할일 상태 변경 실패:', error);
        alert('할일 상태를 변경하는 중 오류가 발생했습니다: ' + error.message);
    }
}

// 할일 수정 (Realtime Database 사용)
async function editTodo(id, newText) {
    if (newText.trim() === '') {
        alert('할일 내용을 입력해주세요!');
        return false;
    }
    
    try {
        const todoRef = ref(db, `todos/${id}`);
        await update(todoRef, {
            text: newText.trim()
        });
        console.log('✅ 할일 수정 성공:', id);
        return true;
    } catch (error) {
        console.error('❌ 할일 수정 실패:', error);
        alert('할일을 수정하는 중 오류가 발생했습니다: ' + error.message);
        return false;
    }
}

// 필터링된 할일 목록 가져오기
function getFilteredTodos() {
    switch (currentFilter) {
        case 'active':
            return todos.filter(todo => !todo.completed);
        case 'completed':
            return todos.filter(todo => todo.completed);
        default:
            return todos;
    }
}

// 할일 목록 렌더링
function renderTodos() {
    const filteredTodos = getFilteredTodos();
    
    if (filteredTodos.length === 0) {
        todoList.innerHTML = `
            <li class="empty-state">
                <div class="empty-state-icon">📭</div>
                <div class="empty-state-text">할일이 없습니다</div>
            </li>
        `;
    } else {
        todoList.innerHTML = filteredTodos.map(todo => `
            <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <input 
                    type="checkbox" 
                    class="todo-checkbox" 
                    ${todo.completed ? 'checked' : ''}
                    onchange="toggleTodo('${todo.id}')"
                >
                <span class="todo-text" id="text-${todo.id}">${escapeHtml(todo.text)}</span>
                <div class="todo-actions">
                    <button class="btn btn-edit" onclick="startEdit('${todo.id}')">수정</button>
                    <button class="btn btn-danger" onclick="deleteTodo('${todo.id}')">삭제</button>
                </div>
            </li>
        `).join('');
    }
    
    updateStats();
}

// 할일 수정 시작
function startEdit(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    const textElement = document.getElementById(`text-${id}`);
    const currentText = todo.text;
    
    // 입력 필드로 변경
    textElement.outerHTML = `
        <input 
            type="text" 
            class="todo-text editing" 
            id="edit-${id}" 
            value="${escapeHtml(currentText)}"
            onkeydown="handleEditKeydown(event, '${id}')"
            onblur="finishEdit('${id}')"
        >
    `;
    
    // 입력 필드에 포커스 및 선택
    const editInput = document.getElementById(`edit-${id}`);
    editInput.focus();
    editInput.select();
}

// 수정 중 키보드 이벤트 처리
function handleEditKeydown(event, id) {
    if (event.key === 'Enter') {
        event.preventDefault();
        finishEdit(id);
    } else if (event.key === 'Escape') {
        cancelEdit(id);
    }
}

// 할일 수정 완료
async function finishEdit(id) {
    const editInput = document.getElementById(`edit-${id}`);
    if (!editInput) return;
    
    const newText = editInput.value;
    const success = await editTodo(id, newText);
    if (!success) {
        // 수정 실패 시 원래 텍스트로 복원
        cancelEdit(id);
    }
}

// 할일 수정 취소
function cancelEdit(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    const editInput = document.getElementById(`edit-${id}`);
    if (editInput) {
        editInput.outerHTML = `<span class="todo-text" id="text-${id}">${escapeHtml(todo.text)}</span>`;
    }
}

// 완료된 할일 모두 삭제 (Realtime Database 사용)
async function clearCompleted() {
    const completedTodos = todos.filter(todo => todo.completed);
    const completedCount = completedTodos.length;
    
    if (completedCount === 0) {
        alert('완료된 할일이 없습니다.');
        return;
    }
    
    if (confirm(`완료된 ${completedCount}개의 할일을 삭제하시겠습니까?`)) {
        try {
            const deletePromises = completedTodos.map(todo => {
                const todoRef = ref(db, `todos/${todo.id}`);
                return remove(todoRef);
            });
            await Promise.all(deletePromises);
            console.log('✅ 완료된 할일 삭제 성공:', completedCount, '개');
        } catch (error) {
            console.error('❌ 완료된 할일 삭제 실패:', error);
            alert('완료된 할일을 삭제하는 중 오류가 발생했습니다: ' + error.message);
        }
    }
}

// 통계 업데이트
function updateStats() {
    const activeCount = todos.filter(todo => !todo.completed).length;
    const totalCount = todos.length;
    todoCount.textContent = `${totalCount}개의 할일 (${activeCount}개 진행중)`;
}

// HTML 이스케이프 (XSS 방지)
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 필터 변경
function setFilter(filter) {
    currentFilter = filter;
    filterBtns.forEach(btn => {
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    renderTodos();
}

// 이벤트 리스너
addBtn.addEventListener('click', addTodo);

todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

clearCompletedBtn.addEventListener('click', clearCompleted);

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        setFilter(btn.dataset.filter);
    });
});

// HTML onclick에서 사용할 수 있도록 전역 함수로 등록
window.toggleTodo = toggleTodo;
window.deleteTodo = deleteTodo;
window.startEdit = startEdit;
window.handleEditKeydown = handleEditKeydown;
window.finishEdit = finishEdit;
window.cancelEdit = cancelEdit;

// 초기화
loadTodos();

