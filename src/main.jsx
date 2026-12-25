import React from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,Link} from 'react-router-dom';
import {AuthProvider,Guard,Shell,Brand} from './components/ui';
import Landing from './pages/Landing';
import AuthPage from './pages/Auth';
import Dashboard,{MyLinks,LinkDetails,Profile} from './pages/Dashboard';
import Viewer from './pages/Viewer';
import {AdminOverview,AdminSessions,AdminList,AdminDomains,AdminSettings} from './pages/Admin';
import './styles.css';
function Missing(){return <div className="notfound"><Brand/><h1>Page unavailable</h1><p>The requested path does not exist.</p><Link className="btn primary" to="/">Back to home</Link></div>}
createRoot(document.getElementById('root')).render(<BrowserRouter><AuthProvider><Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={<AuthPage key="login"/>}/><Route path="/register" element={<AuthPage key="register" register/>}/><Route element={<Guard/>}><Route element={<Shell/>}><Route path="/dashboard" element={<Dashboard/>}/><Route path="/links" element={<MyLinks/>}/><Route path="/links/:id" element={<LinkDetails/>}/><Route path="/profile" element={<Profile/>}/></Route></Route><Route element={<Guard admin/>}><Route element={<Shell admin/>}><Route path="/admin" element={<AdminOverview/>}/><Route path="/admin/sessions" element={<AdminSessions/>}/><Route path="/admin/users" element={<AdminList key="users" kind="users"/>}/><Route path="/admin/links" element={<AdminList key="links" kind="links"/>}/><Route path="/admin/logs" element={<AdminList key="logs" kind="logs"/>}/><Route path="/admin/domains" element={<AdminDomains/>}/><Route path="/admin/settings" element={<AdminSettings/>}/></Route></Route><Route path="/viewer/:code" element={<Viewer/>}/><Route path="/:code" element={<Viewer/>}/><Route path="*" element={<Missing/>}/></Routes></AuthProvider></BrowserRouter>);
