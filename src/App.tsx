import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, PieChart, Pie
} from 'recharts';
import { 
  LayoutDashboard, CheckSquare, Calendar, FileText, 
  Plus, Bell, Search, Filter, ArrowLeft, Menu, X,
  ChevronRight, MoreVertical, AlertCircle,
  Tractor, Sprout, Footprints, ExternalLink, Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Task, TaskStatus, Priority, Category, ScheduleItem, Reminder } from './types.ts';
import { persistenceService } from './services/persistenceService.ts';
import { reportService } from './services/reportService.ts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type View = 'dashboard' | 'tasks' | 'schedules' | 'reports';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isRemindersOpen, setRemindersOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [taskStatusFilter, setTaskStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleItem | null>(null);

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  useEffect(() => {
    setTasks(persistenceService.getTasks());
    setSchedules(persistenceService.getSchedules());
    setReminders(persistenceService.getReminders());
  }, []);

  const saveTasks = (newTasks: Task[]) => {
    setTasks(newTasks);
    persistenceService.saveTasks(newTasks);
  };

  const handleTaskSubmit = (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingTask) {
      const updated = tasks.map(t => t.id === editingTask.id ? { 
        ...t, 
        ...taskData, 
        updatedAt: new Date().toISOString() 
      } : t);
      saveTasks(updated);
    } else {
      const newTask: Task = {
        ...taskData,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      saveTasks([newTask, ...tasks]);
    }
    setShowTaskModal(false);
    setEditingTask(null);
  };

  const handleScheduleSubmit = (scheduleData: Omit<ScheduleItem, 'id'>) => {
    if (editingSchedule) {
      const updated = schedules.map(s => s.id === editingSchedule.id ? { ...s, ...scheduleData } : s);
      setSchedules(updated);
      persistenceService.saveSchedules(updated);
    } else {
      const newSchedule: ScheduleItem = {
        ...scheduleData,
        id: Math.random().toString(36).substr(2, 9),
      };
      const updated = [...schedules, newSchedule];
      setSchedules(updated);
      persistenceService.saveSchedules(updated);
    }
    setShowScheduleModal(false);
    setEditingSchedule(null);
  };

  const deleteTask = (id: string) => {
    const updated = tasks.filter(t => t.id !== id);
    saveTasks(updated);
  };

  const deleteSchedule = (id: string) => {
    const updated = schedules.filter(s => s.id !== id);
    setSchedules(updated);
    persistenceService.saveSchedules(updated);
  };

  const exportData = () => {
    const data = {
      tasks,
      schedules,
      reminders,
      version: '1.0',
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agriflow_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.tasks) {
          setTasks(data.tasks);
          persistenceService.saveTasks(data.tasks);
        }
        if (data.schedules) {
          setSchedules(data.schedules);
          persistenceService.saveSchedules(data.schedules);
        }
        if (data.reminders) {
          setReminders(data.reminders);
          persistenceService.saveReminders(data.reminders);
        }
        alert('Data imported successfully!');
      } catch (err) {
        alert('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  const updateTaskStatus = (id: string, status: TaskStatus) => {
    const updated = tasks.map(t => t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t);
    saveTasks(updated);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'schedules', label: 'Schedule', icon: Calendar },
    { id: 'reports', label: 'Reports', icon: FileText },
  ];

  const handleNavigate = (view: View) => {
    setCurrentView(view);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans overflow-hidden relative">
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
            />
            <motion.aside 
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 bottom-0 w-72 bg-emerald-900 text-white z-50 flex flex-col shadow-2xl"
            >
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-500 p-2 rounded-lg">
                    <Tractor className="w-6 h-6 text-white" />
                  </div>
                  <span className="font-bold text-xl tracking-tight">AgriFlow</span>
                </div>
                <button 
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 hover:bg-emerald-800 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <nav className="flex-1 px-4 py-8 space-y-3">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.id as View)}
                    className={cn(
                      "w-full flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-200 text-lg",
                      currentView === item.id 
                        ? "bg-emerald-700 text-white shadow-lg border border-emerald-600" 
                        : "text-emerald-100 hover:bg-emerald-800/80"
                    )}
                  >
                    <item.icon className="w-6 h-6 shrink-0" />
                    <span className="font-medium">{item.label}</span>
                  </button>
                ))}
              </nav>

              <div className="p-6 bg-emerald-950/50 mt-auto border-t border-emerald-800 space-y-3">
                <p className="text-[10px] font-black uppercase text-emerald-500 tracking-widest mb-1 opacity-60">Mobile App Setup</p>
                
                <a 
                  href={window.location.origin}
                  target="_blank" 
                  rel="noreferrer"
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl transition-all shadow-lg shadow-emerald-900/20 font-bold text-sm"
                >
                  <span className="flex items-center gap-2">
                    <ExternalLink className="w-4 h-4" /> 1. Open Full App
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-40" />
                </a>

                <div className="p-4 bg-emerald-900/40 rounded-xl border border-emerald-800/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Download className="w-4 h-4 text-emerald-400" />
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">2. Install to Home</span>
                  </div>
                  <ol className="text-[11px] text-emerald-100/70 leading-relaxed list-decimal ml-4 space-y-1">
                    <li>Open this page in Chrome (Android) or Safari (iOS).</li>
                    <li>Tap the <strong>menu icon (⋮ or Share)</strong>.</li>
                    <li>Select <strong>"Add to Home screen"</strong> or "Install".</li>
                  </ol>
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-emerald-800/30">
                  <button 
                    onClick={exportData}
                    className="w-full flex items-center justify-between gap-3 px-4 py-2 bg-emerald-800/20 hover:bg-emerald-800/40 text-emerald-200 rounded-lg transition-all border border-emerald-700/30 font-bold text-[10px] uppercase tracking-wider"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="w-3 h-3" /> Backup Data
                    </span>
                  </button>
                  <p className="text-[9px] text-emerald-500/50 text-center uppercase tracking-tighter">Project ZIP available in Settings</p>
                </div>
                
                <div className="flex items-center gap-4 p-2 bg-emerald-900/50 rounded-xl">
                  <div className="w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-lg shadow-inner">FM</div>
                  <div className="overflow-hidden">
                    <p className="text-sm font-bold truncate">Kevin O.</p>
                    <p className="text-xs text-emerald-400 font-medium truncate opacity-80">Estate Manager</p>
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden w-full">
        {/* Header */}
        <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-3 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl transition-all duration-200 group flex items-center gap-2 border border-emerald-200"
            >
              <Menu className="w-6 h-6 group-hover:scale-110 transition-transform" />
              <span className="font-bold text-sm">MENU</span>
            </button>
            <div className="h-6 w-px bg-gray-200 hidden md:block"></div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-[#1A1A1A] capitalize">{currentView}</h1>
              <p className="text-xs text-gray-400 font-medium">Estate West • {new Date().toDateString()}</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <div className="relative group">
              <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-emerald-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Find tasks, tools, records..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-6 py-3 bg-gray-50 border border-transparent rounded-2xl text-sm w-80 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
              />
            </div>
            <button 
              onClick={() => setRemindersOpen(true)}
              className="relative p-3 bg-gray-50 hover:bg-gray-100 rounded-2xl transition-all border border-transparent hover:border-gray-200"
            >
              <Bell className="w-6 h-6 text-gray-600" />
              {reminders.length > 0 && (
                <span className="absolute top-3 right-3 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
              )}
            </button>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 overflow-y-auto p-8 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {currentView === 'dashboard' && (
                <Dashboard 
                  tasks={tasks} 
                  setCurrentView={setCurrentView} 
                />
              )}
              {currentView === 'tasks' && (
                <TasksView 
                  tasks={tasks.filter(t => {
                    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                       t.description?.toLowerCase().includes(searchQuery.toLowerCase());
                    const matchesFilter = taskStatusFilter === 'all' || t.status === taskStatusFilter;
                    return matchesSearch && matchesFilter;
                  })} 
                  currentFilter={taskStatusFilter}
                  onFilterChange={setTaskStatusFilter}
                  onOpenModal={() => {
                    setEditingTask(null);
                    setShowTaskModal(true);
                  }} 
                  onEdit={(task) => {
                    setEditingTask(task);
                    setShowTaskModal(true);
                  }}
                  onStatusChange={updateTaskStatus} 
                  onDelete={deleteTask}
                />
              )}
              {currentView === 'schedules' && (
                <SchedulesView 
                  schedules={schedules} 
                  onOpenModal={() => {
                    setEditingSchedule(null);
                    setShowScheduleModal(true);
                  }} 
                  onEdit={(s) => {
                    setEditingSchedule(s);
                    setShowScheduleModal(true);
                  }}
                  onDelete={deleteSchedule}
                />
              )}
              {currentView === 'reports' && (
                <ReportsView 
                  tasks={tasks} 
                  onExport={exportData} 
                  onImport={importData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <AnimatePresence>
        {showTaskModal && (
          <TaskFormModal 
            onClose={() => {
              setShowTaskModal(false);
              setEditingTask(null);
            }}
            onSubmit={handleTaskSubmit}
            initialData={editingTask}
          />
        )}
        {showScheduleModal && (
          <ScheduleFormModal 
            onClose={() => {
              setShowScheduleModal(false);
              setEditingSchedule(null);
            }}
            onSubmit={handleScheduleSubmit}
            initialData={editingSchedule}
          />
        )}
        {isRemindersOpen && (
          <RemindersDrawer 
            reminders={reminders}
            tasks={tasks}
            onClose={() => setRemindersOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}


function Dashboard({ tasks, setCurrentView }: { tasks: Task[], setCurrentView: (v: View) => void }) {
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;
  const inProgressTasks = tasks.filter(t => t.status === 'in-progress').length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const efficiency = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const data = [
    { name: 'Pending', count: pendingTasks, color: '#FCD34D' },
    { name: 'In Progress', count: inProgressTasks, color: '#60A5FA' },
    { name: 'Completed', count: completedTasks, color: '#34D399' },
  ];

  const categories = [
    { label: 'Crops', key: 'crops', icon: Sprout, color: 'bg-emerald-500' },
    { label: 'Livestock', key: 'livestock', icon: Footprints, color: 'bg-amber-500' },
    { label: 'Machinery', key: 'machinery', icon: Tractor, color: 'bg-blue-500' },
    { label: 'General', key: 'general', icon: MoreVertical, color: 'bg-gray-400' },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome & Weather Section */}
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 bg-gradient-to-br from-emerald-800 to-emerald-950 p-8 rounded-3xl text-white shadow-xl shadow-emerald-900/20 relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-3xl font-black mb-2">Good Day, Kevin!</h2>
            <p className="text-emerald-100 opacity-80 max-w-md">The harvest forecast is looking optimal today. You have {pendingTasks} tasks waiting for your attention.</p>
            <button 
              onClick={() => setCurrentView('tasks')}
              className="mt-6 bg-white text-emerald-900 px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-emerald-50 transition-colors shadow-lg"
            >
              View All Tasks
            </button>
          </div>
          <Tractor className="absolute -right-8 -bottom-8 w-64 h-64 text-white/5 -rotate-12" />
        </div>
        
        <div className="w-full md:w-80 bg-white p-8 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Local Weather</p>
              <h3 className="text-xl font-bold">24°C • Sunny</h3>
            </div>
            <div className="p-3 bg-amber-50 rounded-2xl">
              <Sprout className="w-6 h-6 text-amber-600" />
            </div>
          </div>
          <div className="mt-8 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Humidity</span>
              <span className="font-bold text-gray-700">42%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Rain Prob.</span>
              <span className="font-bold text-gray-700">5%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Wind Speed</span>
              <span className="font-bold text-gray-700">12 km/h</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Pending Tasks', val: pendingTasks, icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'In Progress', val: inProgressTasks, icon: Sprout, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Completed', val: completedTasks, icon: CheckSquare, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Efficiency', val: `${efficiency}%`, icon: FileText, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group hover:border-emerald-200 transition-all">
            <div className={cn("p-4 rounded-xl group-hover:scale-110 transition-transform", stat.bg)}>
              <stat.icon className={cn("w-6 h-6", stat.color)} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
              <p className="text-2xl font-bold">{stat.val}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-[#1A1A1A]">
        {/* Chart Column */}
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-lg font-bold">Task Overview</h2>
          </div>
          <div className="h-80 w-full">
            {tasks.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
                  <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={40}>
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <LayoutDashboard className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-medium text-sm">No data to display yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Category Column */}
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
          <h2 className="text-lg font-bold mb-8">Work Categories</h2>
          <div className="space-y-6">
            {categories.map((cat, i) => {
              const count = tasks.filter(t => t.category === cat.key).length;
              const percentage = tasks.length > 0 ? (count / tasks.length) * 100 : 0;
              return (
                <div key={i} className="flex items-center gap-4">
                  <div className={cn("p-2 rounded-lg", cat.color)}>
                    <cat.icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium">{cat.label}</span>
                      <span className="text-xs text-gray-500">{count} items</span>
                    </div>
                    <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        className={cn("h-full rounded-full", cat.color)} 
                      ></motion.div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function RemindersDrawer({ reminders, tasks, onClose }: { reminders: Reminder[], tasks: Task[], onClose: () => void }) {
  // Generate some "virtual" reminders based on upcoming tasks
  const upcomingTasks = tasks
    .filter(t => t.status !== 'completed')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  return (
    <div className="fixed inset-0 z-[200] flex justify-end">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full max-w-sm bg-white h-full shadow-2xl flex flex-col"
      >
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 rounded-lg">
              <Bell className="w-5 h-5 text-amber-600" />
            </div>
            <h2 className="font-bold text-lg">Notifications</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-50 rounded-lg"><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Pending Deadlines</h3>
            <div className="space-y-4">
              {upcomingTasks.map(task => {
                const isOverdue = new Date(task.dueDate).getTime() < new Date().getTime();
                return (
                  <div key={task.id} className="p-4 rounded-2xl border border-gray-100 hover:border-emerald-200 transition-all group">
                    <div className="flex justify-between items-start mb-2">
                      <span className={cn(
                        "text-[10px] font-black uppercase px-2 py-0.5 rounded",
                        isOverdue ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"
                      )}>
                        {isOverdue ? 'Overdue' : 'Due Soon'}
                      </span>
                      <span className="text-xs text-gray-400">{new Date(task.dueDate).toLocaleDateString()}</span>
                    </div>
                    <p className="font-bold text-sm text-[#1A1A1A]">{task.title}</p>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1">{task.description}</p>
                  </div>
                );
              })}
              {upcomingTasks.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-400">All caught up!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function TaskFormModal({ onClose, onSubmit, initialData }: { onClose: () => void, onSubmit: (t: any) => void, initialData?: Task | null }) {
  const [formData, setFormData] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    status: initialData?.status || 'pending' as TaskStatus,
    priority: initialData?.priority || 'medium' as Priority,
    category: initialData?.category || 'general' as Category,
    dueDate: initialData?.dueDate?.split('T')[0] || new Date().toISOString().split('T')[0]
  });

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden"
      >
        <div className="px-8 py-6 bg-emerald-900 text-white flex items-center justify-between">
          <h2 className="text-xl font-bold">{initialData ? 'Edit Farm Task' : 'Plan New Farm Task'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-emerald-800 rounded-lg transition-colors"><X className="w-6 h-6" /></button>
        </div>
        <form 
          className="p-8 space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(formData);
          }}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Task Title</label>
              <input 
                required
                type="text" 
                placeholder="e.g. Irrigation filter cleaning"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Description</label>
              <textarea 
                rows={3}
                placeholder="Specific details or coordinates..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none"
              ></textarea>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Category</label>
                <select 
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                >
                  <option value="crops">Crops</option>
                  <option value="livestock">Livestock</option>
                  <option value="machinery">Machinery</option>
                  <option value="general">General</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Priority</label>
                <select 
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Due Date</label>
              <input 
                required
                type="date" 
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
              />
            </div>
          </div>
          <div className="flex gap-4 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-4 font-bold text-gray-500 hover:bg-gray-50 rounded-2xl transition-colors border border-gray-100">Cancel</button>
            <button type="submit" className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 transition-colors">Assign Task</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ScheduleFormModal({ onClose, onSubmit, initialData }: { onClose: () => void, onSubmit: (s: any) => void, initialData?: ScheduleItem | null }) {
  const [formData, setFormData] = useState({
    dayOfWeek: initialData?.dayOfWeek || 'Monday',
    timeOfDay: initialData?.timeOfDay || '08:00 AM',
    activity: initialData?.activity || '',
    location: initialData?.location || '',
    isRecurring: initialData?.isRecurring !== undefined ? initialData.isRecurring : true
  });

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden"
      >
        <div className="px-8 py-6 bg-emerald-900 text-white flex items-center justify-between">
          <h2 className="text-xl font-bold">{initialData ? 'Edit Weekly Routine' : 'Add Weekly Routine'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-emerald-800 rounded-lg transition-colors"><X className="w-6 h-6" /></button>
        </div>
        <form 
          className="p-8 space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(formData);
          }}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Activity Name</label>
              <input 
                required
                type="text" 
                placeholder="e.g. Livestock feeding / Soil PH Test"
                value={formData.activity}
                onChange={(e) => setFormData({ ...formData, activity: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Day</label>
                <select 
                  value={formData.dayOfWeek}
                  onChange={(e) => setFormData({ ...formData, dayOfWeek: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                >
                  {days.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Time</label>
                <input 
                  required
                  type="text" 
                  placeholder="e.g. 06:00 AM"
                  value={formData.timeOfDay}
                  onChange={(e) => setFormData({ ...formData, timeOfDay: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Location</label>
              <input 
                type="text" 
                placeholder="e.g. Sector B / Grain Silo"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
              />
            </div>
            <label className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl cursor-pointer hover:bg-emerald-50 transition-colors">
              <input 
                type="checkbox" 
                checked={formData.isRecurring}
                onChange={(e) => setFormData({ ...formData, isRecurring: e.target.checked })}
                className="w-5 h-5 accent-emerald-600"
              />
              <span className="text-sm font-bold text-gray-700">Recurring weekly activity</span>
            </label>
          </div>
          <div className="flex gap-4 pt-4">
            <button type="button" onClick={onClose} className="flex-1 py-4 font-bold text-gray-500 hover:bg-gray-50 rounded-2xl transition-colors border border-gray-100">Cancel</button>
            <button type="submit" className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 transition-colors">Add to Routine</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function TasksView({ tasks, currentFilter, onFilterChange, onOpenModal, onEdit, onStatusChange, onDelete }: { 
  tasks: Task[], 
  currentFilter: TaskStatus | 'all',
  onFilterChange: (f: TaskStatus | 'all') => void,
  onOpenModal: () => void,
  onEdit: (task: Task) => void,
  onStatusChange: (id: string, status: TaskStatus) => void,
  onDelete: (id: string) => void
}) {
  return (
    <div className="space-y-6 text-[#1A1A1A]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3 bg-white p-1 rounded-2xl border border-gray-100 shadow-sm">
          {(['all', 'pending', 'in-progress', 'completed'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => onFilterChange(filter)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all",
                currentFilter === filter 
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20" 
                  : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
              )}
            >
              {filter}
            </button>
          ))}
        </div>
        <button 
          onClick={onOpenModal}
          className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-semibold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 active:scale-95 w-full sm:w-auto justify-center"
        >
          <Plus className="w-5 h-5" /> Add Task
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 whitespace-nowrap">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Title</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Priority</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Due Date</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => onEdit(task)}
                      className="text-left group/title focus:outline-none"
                    >
                      <p className="font-bold text-[#1A1A1A] group-hover/title:text-emerald-700 transition-colors">{task.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{task.description || 'No description'}</p>
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium px-2 py-1 bg-gray-100 rounded-md capitalize">{task.category}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        task.priority === 'high' ? 'bg-red-500' : task.priority === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                      )}></div>
                      <span className="text-xs font-medium capitalize">{task.priority}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-xs font-medium">{new Date(task.dueDate).toLocaleDateString()}</p>
                  </td>
                  <td className="px-6 py-4">
                      <select 
                        value={task.status}
                        onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                        className={cn(
                          "text-xs font-bold px-3 py-1 rounded-full outline-none border-none cursor-pointer",
                          task.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 
                          task.status === 'in-progress' ? 'bg-blue-100 text-blue-700' : 
                          'bg-amber-100 text-amber-700'
                        )}
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In-Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => onEdit(task)}
                        className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                        title="Edit Task"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => onDelete(task.id)}
                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        title="Delete Task"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {tasks.length === 0 && (
          <div className="py-20 text-center">
            <CheckSquare className="w-12 h-12 text-gray-200 mx-auto mb-4" />
            <p className="text-gray-500 font-medium">No tasks found. Start by adding one.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SchedulesView({ schedules, onOpenModal, onEdit, onDelete }: { schedules: ScheduleItem[], onOpenModal: () => void, onEdit: (s: ScheduleItem) => void, onDelete: (id: string) => void }) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-[#1A1A1A]">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-xl font-bold">Weekly Routine</h2>
          <p className="text-sm text-gray-400 font-medium">Master schedule for all estate activities</p>
        </div>
        <button 
          onClick={onOpenModal}
          className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 active:scale-95 flex items-center gap-2"
        >
          <Plus className="w-5 h-5" /> Add Routine
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {days.map(day => (
          <div key={day} className="space-y-4">
            <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest text-center px-2 py-1 bg-gray-50 rounded-lg">{day.substring(0, 3)}</h3>
            <div className="min-h-[300px] bg-gray-100/50 rounded-2xl p-3 space-y-3">
              {schedules
                .filter(s => s.dayOfWeek === day)
                .map(item => (
                  <div key={item.id} className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative group">
                    <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={() => onEdit(item)}
                        className="p-1 text-gray-300 hover:text-emerald-500 rounded bg-white border border-gray-50 shadow-sm"
                        title="Edit Item"
                      >
                        <FileText className="w-3 h-3" />
                      </button>
                      <button 
                        onClick={() => onDelete(item.id)}
                        className="p-1 text-gray-300 hover:text-red-500 rounded bg-white border border-gray-50 shadow-sm"
                        title="Delete Item"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[10px] font-black text-emerald-600 tracking-tighter mb-1 uppercase bg-emerald-50 w-fit px-1.5 rounded">{item.timeOfDay}</p>
                    <p className="text-xs font-bold text-gray-900 leading-tight pr-4">{item.activity}</p>
                    {item.location && <p className="text-[10px] text-gray-400 font-medium uppercase mt-1">@ {item.location}</p>}
                  </div>
                ))}
              {schedules.filter(s => s.dayOfWeek === day).length === 0 && (
                <div className="h-full flex items-center justify-center border-2 border-dashed border-gray-200 rounded-xl py-6">
                  <p className="text-[10px] text-gray-300 font-bold uppercase tracking-wider text-center">Empty Day</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


function ReportsView({ tasks, onExport, onImport }: { 
  tasks: Task[], 
  onExport: () => void,
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void 
}) {
  return (
    <div className="max-w-2xl mx-auto space-y-8 py-12 text-[#1A1A1A]">
      <div className="text-center space-y-4">
        <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
          <FileText className="w-10 h-10 text-emerald-600" />
        </div>
        <h2 className="text-2xl font-bold">Reporting & Backup</h2>
        <p className="text-gray-500">Manage your farm data with professional PDF reports and cloud-agnostic backups.</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <button 
          onClick={() => {
            console.log('Generating report...');
            reportService.generateTaskReport(tasks);
          }}
          className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between group hover:border-emerald-200 transition-all"
        >
          <div className="flex items-center gap-4 text-left">
            <div className="p-3 bg-gray-50 rounded-xl group-hover:bg-emerald-50 transition-colors">
              <CheckSquare className="w-6 h-6 text-gray-400 group-hover:text-emerald-600" />
            </div>
            <div>
              <p className="font-bold">Tasks Activity Report (PDF)</p>
              <p className="text-sm text-gray-500">Download status, priority, and progress overview.</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-emerald-500 transition-colors" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button 
            onClick={onExport}
            className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col gap-3 group hover:border-emerald-200 transition-all text-left"
          >
            <div className="p-3 bg-gray-50 rounded-xl w-fit group-hover:bg-emerald-50">
              <FileText className="w-6 h-6 text-gray-400 group-hover:text-emerald-600" />
            </div>
            <div>
              <p className="font-bold">Export Backup</p>
              <p className="text-xs text-gray-500">Download all data as JSON.</p>
            </div>
          </button>

          <label className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col gap-3 group hover:border-emerald-200 transition-all text-left cursor-pointer">
            <input type="file" className="hidden" accept=".json" onChange={onImport} />
            <div className="p-3 bg-gray-50 rounded-xl w-fit group-hover:bg-emerald-50">
              <Plus className="w-6 h-6 text-gray-400 group-hover:text-emerald-600" />
            </div>
            <div>
              <p className="font-bold">Import Backup</p>
              <p className="text-xs text-gray-500">Restore from a JSON file.</p>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
}
