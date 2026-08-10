import { useState, ReactNode } from 'react';
import {
  AppBar,
  Avatar,
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  FolderOpen as FolderOpenIcon,
  Group as GroupIcon,
  History as HistoryIcon,
  Logout as LogoutIcon,
  Memory as MemoryIcon,
  Menu as MenuIcon,
  NightsStay as NightsStayIcon,
  Person as PersonIcon,
  Public as PublicIcon,
  Shield as ShieldIcon,
  Translate as TranslateIcon,
  WbSunny as WbSunnyIcon
} from '@mui/icons-material';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useAlert } from '../context/AlertContext';
import { getErrorMessage } from '../api/client';

const DRAWER_WIDTH = 250;

interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
  permission?: string;
}

interface Section {
  title: string;
  items: NavItem[];
}

export default function Layout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasPermission, hasRole } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const { showError, showSuccess } = useAlert();

  const sections: Section[] = [
    {
      title: 'General',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon /> },
        { label: 'Profile', path: '/profile', icon: <PersonIcon /> },
        { label: 'Users', path: '/users', icon: <GroupIcon />, permission: 'VIEW_USERS' },
        { label: 'Audit Logs', path: '/audit', icon: <HistoryIcon />, permission: 'VIEW_AUDIT_LOGS' }
      ].filter((item) => !item.permission || hasPermission(item.permission))
    },
    {
      title: 'Projects',
      items: [
        { label: 'Projects', path: '/projects', icon: <FolderOpenIcon />, permission: 'VIEW_PROJECTS' },
        {
          label: 'Translatrix',
          path: '/projects/proj_translatrix_001',
          icon: <TranslateIcon />,
          permission: 'VIEW_PROJECTS'
        },
        {
          label: 'Orbisporte',
          path: '/projects/proj_orbisporte_001',
          icon: <PublicIcon />,
          permission: 'VIEW_PROJECTS'
        },
        {
          label: 'Spectra Cortex',
          path: '/projects/proj_spectracortex_001',
          icon: <MemoryIcon />,
          permission: 'VIEW_PROJECTS'
        },
        {
          label: 'Spectra Face Voice',
          path: '/projects/proj_spectrafacevoice_001',
          icon: <ShieldIcon />,
          permission: 'VIEW_PROJECTS'
        },
        {
          label: 'URAI-Unified Responsible AI',
          path: '/projects/proj_urai_001',
          icon: <PublicIcon />,
          permission: 'VIEW_PROJECTS'
        }
      ].filter((item) => !item.permission || hasPermission(item.permission))
    }
  ];

  const allItems = sections.flatMap((section) => section.items);
  const pageTitle =
    [...allItems]
      .sort((a, b) => b.path.length - a.path.length)
      .find((item) => location.pathname.startsWith(item.path))?.label ?? 'Spectra Sentinel';

  const handleLogout = async () => {
    try {
      await logout();
      showSuccess('Logged out successfully');
    } catch (error) {
      showError(getErrorMessage(error));
    } finally {
      navigate('/login');
    }
  };

  const sidebar = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'primary.main',
            color: '#fff'
          }}
        >
          <ShieldIcon />
        </Box>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1 }}>
Spectra Sentinel
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Identity & Access
          </Typography>
        </Box>
      </Box>
      <Divider />
      <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
        {sections.map((section) => (
          <Box key={section.title}>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                px: 2.5,
                pt: 2,
                pb: 0.5,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: 1,
                color: 'text.secondary'
              }}
            >
              {section.title}
            </Typography>
            <List sx={{ px: 1, pt: 0 }}>
              {section.items.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
                    <ListItemButton
                      component={RouterLink}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      selected={active}
                      sx={{
                        borderRadius: 3,
                        '&.Mui-selected': {
                          backgroundColor: 'primary.main',
                          color: '#fff',
                          '& .MuiListItemIcon-root': { color: '#fff' },
                          '&:hover': { backgroundColor: 'primary.dark' }
                        }
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                      <ListItemText primary={item.label} />
                    </ListItemButton>
                  </ListItem>
                );
              })}
            </List>
          </Box>
        ))}
      </Box>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ bgcolor: 'secondary.main' }}>{user?.name?.charAt(0) ?? '?'}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" noWrap>
              {user?.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {user?.role ?? ''}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {isMobile ? (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
          >
            {sidebar}
          </Drawer>
        ) : (
          <Drawer
            variant="permanent"
            open
            sx={{
              width: DRAWER_WIDTH,
              '& .MuiDrawer-paper': { width: DRAWER_WIDTH, border: 'none' }
            }}
          >
            {sidebar}
          </Drawer>
        )}
      </Box>

      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Toolbar>
            {isMobile && (
              <IconButton edge="start" onClick={() => setMobileOpen(true)} sx={{ mr: 1 }}>
                <MenuIcon />
              </IconButton>
            )}
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              {pageTitle}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Tooltip title={mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}>
              <IconButton onClick={toggleMode} color="inherit">
                {mode === 'light' ? <NightsStayIcon /> : <WbSunnyIcon />}
              </IconButton>
            </Tooltip>
            <Tooltip title="Account">
              <IconButton
                onClick={(event) => setAnchorEl(event.currentTarget)}
                size="small"
                sx={{ ml: 1 }}
              >
                <Avatar sx={{ width: 36, height: 36, bgcolor: 'secondary.main' }}>
                  {user?.name?.charAt(0) ?? '?'}
                </Avatar>
              </IconButton>
            </Tooltip>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem disabled>
                <Typography variant="subtitle2">{user?.email}</Typography>
              </MenuItem>
              <Divider />
              <MenuItem onClick={() => { setAnchorEl(null); navigate('/profile'); }}>
                <ListItemIcon>
                  <PersonIcon fontSize="small" />
                </ListItemIcon>
                Profile
              </MenuItem>
              {hasRole('ADMIN') && (
                <MenuItem onClick={() => { setAnchorEl(null); navigate('/users'); }}>
                  <ListItemIcon>
                    <GroupIcon fontSize="small" />
                  </ListItemIcon>
                  User Management
                </MenuItem>
              )}
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                Logout
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 4 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
