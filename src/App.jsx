import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import StudentHomePage from './pages/StudentHomePage';
import LoginPage from './pages/LoginPage';
import ScrollToTop from './components/ScrollToTop';


import GlobalLoader from './components/GlobalLoader';


import { AdminAuthProvider } from './context/AdminAuthContext';
import { AdminNotificationProvider } from './modules/admin/hooks/useAdminNotifications';
import { StudentAuthProvider } from './context/StudentAuthContext';
import { WardenAuthProvider } from './context/WardenAuthContext';
import { SecurityAuthProvider } from './context/SecurityAuthContext';
import { SubscriptionProvider } from './context/SubscriptionContext';
import PlanFeatureGate from './components/PlanFeatureGate';

// SEO Provider
import { SeoProvider } from './seo/SeoContext';

// ============================================================
// AUTH / PUBLIC PAGES 
// ============================================================
const ResetPassword       = lazy(() => import('./pages/ResetPassword'));
const ForgotPassword      = lazy(() => import('./pages/ForgotPassword'));
const PropertyRegistration = lazy(() => import('./pages/PropertyRegistration'));
const TenantRegistration  = lazy(() => import('./pages/TenantRegistration'));

// ============================================================
// STATIC / MARKETING PAGES
// 
// ============================================================
const AboutUs                  = lazy(() => import('./pages/AboutUs'));
const Contact                  = lazy(() => import('./pages/Contact'));
const FAQPage                  = lazy(() => import('./pages/FAQPage'));
const PricingPage              = lazy(() => import('./pages/PricingPage'));
const PrivacyPolicy            = lazy(() => import('./pages/PrivacyPolicy'));
const TermsAndConditions       = lazy(() => import('./pages/TermsAndConditions'));
const CancellationRefundPolicy = lazy(() => import('./pages/CancellationRefundPolicy'));
const ForOwnersPage            = lazy(() => import('./pages/ForOwnersPage'));
const StudentExperiencePage    = lazy(() => import('./pages/StudentExperiencePage'));
const QrCheckinDisplay         = lazy(() => import('./pages/QrCheckinDisplay'));
const NotFound                 = lazy(() => import('./pages/NotFound'));

// ============================================================
// ADMIN MODULE 
// ============================================================
const AdminDashboard       = lazy(() => import('./modules/admin/pages/AdminDashboard'));
const HostelDetails        = lazy(() => import('./modules/admin/pages/HostelDetails'));
const PreBooking           = lazy(() => import('./modules/admin/pages/PreBooking'));
const AddTenant            = lazy(() => import('./modules/admin/pages/AddTenant'));
const AddStaff             = lazy(() => import('./modules/admin/pages/AddStaff'));
const StaffDirectory       = lazy(() => import('./modules/admin/pages/StaffDirectory'));
const StaffProfile         = lazy(() => import('./modules/admin/pages/StaffProfile'));
const AdminSettings        = lazy(() => import('./modules/admin/pages/AdminSettings'));
const AdminRentAgreement   = lazy(() => import('./modules/admin/pages/AdminRentAgreement'));
const RoomChange           = lazy(() => import('./modules/admin/pages/RoomChange'));
const TenantProfile        = lazy(() => import('./modules/admin/pages/TenantProfile'));
const TenantList           = lazy(() => import('./modules/admin/pages/TenantList'));
const AdminPaymentSettings = lazy(() => import('./modules/admin/pages/AdminPaymentSettings'));
const CashPayment          = lazy(() => import('./modules/admin/pages/CashPayment'));
const Announcement         = lazy(() => import('./modules/admin/pages/Announcement'));
const AdminComplaints      = lazy(() => import('./modules/admin/pages/Complaints'));
const AdminPenalties       = lazy(() => import('./modules/admin/pages/Penalties'));
const AdminVisitorPasses   = lazy(() => import('./modules/admin/pages/VisitorPasses'));
const PettyCash            = lazy(() => import('./modules/admin/pages/PettyCash'));
const Attendance           = lazy(() => import('./modules/admin/pages/Attendance'));
const LeaveRequests        = lazy(() => import('./modules/admin/pages/LeaveRequests'));
const OverduePayment       = lazy(() => import('./modules/admin/pages/OverduePayment'));
const Utilities            = lazy(() => import('./modules/admin/pages/Utilities'));
const MessMenu             = lazy(() => import('./modules/admin/pages/MessMenu'));
const StaffFlow            = lazy(() => import('./modules/admin/pages/StaffFlow'));
const AdminLedger          = lazy(() => import('./modules/admin/pages/AdminLedger'));
const StaffSalary          = lazy(() => import('./modules/admin/pages/StaffSalary'));
const AdminEnquiries       = lazy(() => import('./modules/admin/pages/AdminEnquiries'));
const AdminNotifications   = lazy(() => import('./modules/admin/pages/AdminNotifications'));
const QRLogs               = lazy(() => import('./modules/admin/pages/QRLogs'));
const AdminProfile          = lazy(() => import('./modules/admin/pages/AdminProfile'));

// ============================================================
// STUDENT MODULE 
// ============================================================
const StudentLayout    = lazy(() => import('./modules/student/components/StudentLayout'));
const StudentDashboard = lazy(() => import('./modules/student/pages/StudentDashboard'));
const StudentMessMenu  = lazy(() => import('./modules/student/pages/StudentMessMenu'));
const StudentComplaints = lazy(() => import('./modules/student/pages/StudentComplaints'));
const StudentProfile   = lazy(() => import('./modules/student/pages/StudentProfile'));
const StudentBookings  = lazy(() => import('./modules/student/pages/StudentBookings'));
const StudentPayment   = lazy(() => import('./modules/student/pages/StudentPayment'));
const StudentSettings  = lazy(() => import('./modules/student/pages/StudentSettings'));
const NotificationsPage = lazy(() => import('./modules/student/pages/Notifications'));
const Leave            = lazy(() => import('./modules/student/pages/Leave'));
const VisitorPass      = lazy(() => import('./modules/student/pages/VisitorPass'));

// ============================================================
// SUPER ADMIN MODULE (Safe Dynamic Import for Vercel builds)
// ============================================================
const superAdminGlob = import.meta.glob('./modules/super-admin/pages/*.jsx');
const getSuperAdminComponent = (fileName) => {
    const key = `./modules/super-admin/pages/${fileName}.jsx`;
    if (superAdminGlob[key]) {
        return lazy(superAdminGlob[key]);
    }
    return lazy(() => Promise.resolve({ default: () => <NotFound /> }));
};

const MasterLogin      = getSuperAdminComponent('MasterLogin');
const MasterDashboard  = getSuperAdminComponent('MasterDashboard');
const MasterAdminList  = getSuperAdminComponent('MasterAdminList');

// ============================================================
// WARDEN MODULE 
// ============================================================
const WardenLayout         = lazy(() => import('./modules/warden/components/WardenLayout'));
const WardenDashboard      = lazy(() => import('./modules/warden/pages/WardenDashboard'));
const WardenProfile        = lazy(() => import('./modules/warden/pages/WardenProfile'));
const WardenComplaints     = lazy(() => import('./modules/warden/pages/WardenComplaints'));
const WardenVisitorPasses  = lazy(() => import('./modules/warden/pages/WardenVisitorPasses'));
const WardenLeaveRequests  = lazy(() => import('./modules/warden/pages/WardenLeaveRequests'));
const WardenAttendance     = lazy(() => import('./modules/warden/pages/WardenAttendance'));
const WardenAnnouncement   = lazy(() => import('./modules/warden/pages/WardenAnnouncement'));
const WardenHostelDetails  = lazy(() => import('./modules/warden/pages/WardenHostelDetails'));
const WardenPreBooking     = lazy(() => import('./modules/warden/pages/WardenPreBooking'));
const WardenStudents       = lazy(() => import('./modules/warden/pages/WardenStudents'));
const WardenOverdueRecords = lazy(() => import('./modules/warden/pages/WardenOverdueRecords'));
const WardenCashCollection = lazy(() => import('./modules/warden/pages/WardenCashCollection'));
const WardenNotifications  = lazy(() => import('./modules/warden/pages/WardenNotifications'));
const WardenPettyCash      = lazy(() => import('./modules/warden/pages/PettyCash'));
const WardenEnquiries      = lazy(() => import('./modules/warden/pages/WardenEnquiries'));
const WardenPenalties      = lazy(() => import('./modules/warden/pages/WardenPenalties'));
const WardenQRLogs         = lazy(() => import('./modules/warden/pages/WardenQRLogs'));

// ============================================================
// SECURITY MODULE
// ============================================================
const SecurityDashboard    = lazy(() => import('./modules/security/pages/SecurityDashboard'));
const SecurityVisitors     = lazy(() => import('./modules/security/pages/SecurityVisitors'));
const SecurityQRLogs       = lazy(() => import('./modules/security/pages/SecurityQRLogs'));
const SecurityParcels      = lazy(() => import('./modules/security/pages/SecurityParcels'));
const SecurityProfile      = lazy(() => import('./modules/security/pages/SecurityProfile'));

// ============================================================
// APP
// ============================================================
function App() {
  return (
    <HelmetProvider>
      <SeoProvider>
        <Router>
          <AdminAuthProvider>
            <AdminNotificationProvider>
              <StudentAuthProvider>
                <WardenAuthProvider>
                  <SecurityAuthProvider>
                  <SubscriptionProvider>
                      <ScrollToTop />
                      <div className="app-container">
                        <main className="w-full">
                          <Suspense fallback={<GlobalLoader />}>
                            <Routes>

                        {/* ---- PUBLIC / STATIC ---- */}
                        <Route path="/"                element={<StudentHomePage />} />
                        <Route path="/login"           element={<LoginPage loginType="general" />} />
                        <Route path="/tenant-login"    element={<LoginPage loginType="tenant" />} />
                        <Route path="/student-login"   element={<LoginPage loginType="student" />} />
                        <Route path="/reset-password"  element={<ResetPassword />} />
                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/register"        element={<PropertyRegistration />} />
                        <Route path="/tenant-registration" element={<TenantRegistration />} />
                        <Route path="/aboutus"         element={<AboutUs />} />
                        <Route path="/contact"         element={<Contact />} />
                        <Route path="/faq"             element={<FAQPage />} />
                        <Route path="/pricing"         element={<PricingPage />} />
                        <Route path="/privacy"         element={<PrivacyPolicy />} />
                        <Route path="/terms"           element={<TermsAndConditions />} />
                        <Route path="/refund-policy"   element={<CancellationRefundPolicy />} />
                        <Route path="/for-owners"      element={<ForOwnersPage />} />
                        <Route path="/student-experience" element={<StudentExperiencePage />} />
                        <Route path="/qr-display"      element={<QrCheckinDisplay />} />

                        {/* ---- ADMIN MODULE ---- */}
                        <Route path="/admin"                    element={<AdminDashboard />} />
                        <Route path="/admin/hostels"            element={<HostelDetails />} />
                        <Route path="/admin/hostel/:id"         element={<HostelDetails />} />
                        <Route path="/admin/prebooking"         element={<PlanFeatureGate feature="pre_booking" title="Pre-Booking"><PreBooking /></PlanFeatureGate>} />
                        <Route path="/admin/add-tenant"         element={<AddTenant />} />
                        <Route path="/admin/add-staff"          element={<PlanFeatureGate feature="staff_management" title="Staff Management"><AddStaff /></PlanFeatureGate>} />
                        <Route path="/admin/staff"              element={<PlanFeatureGate feature="staff_management" title="Staff Management"><StaffDirectory /></PlanFeatureGate>} />
                        <Route path="/admin/staff/:id"          element={<PlanFeatureGate feature="staff_management" title="Staff Management"><StaffProfile /></PlanFeatureGate>} />
                        <Route path="/admin/room-change"        element={<RoomChange />} />
                        <Route path="/admin/tenant-profile"     element={<TenantProfile />} />
                        <Route path="/admin/tenants"            element={<TenantList />} />
                        <Route path="/admin/settings"           element={<AdminSettings />} />
                        <Route path="/admin/rent-agreement"     element={<PlanFeatureGate feature="rent_agreement" title="Rent Agreement System"><AdminRentAgreement /></PlanFeatureGate>} />
                        <Route path="/admin/complaints"         element={<PlanFeatureGate feature="student_app" title="Complaints" upgradeTitle="Complaints" upgradeMessage="Complaint management is a paid feature. Upgrade your subscription to manage student complaints."><AdminComplaints /></PlanFeatureGate>} />
                        <Route path="/admin/penalties"          element={<PlanFeatureGate feature="financial_controls" title="Penalties" upgradeTitle="Penalties" upgradeMessage="Penalty management is a paid feature. Upgrade your subscription to manage penalties."><AdminPenalties /></PlanFeatureGate>} />
                        <Route path="/admin/visitor-passes"     element={<PlanFeatureGate feature="visitor_passes" title="Visitor Passes"><AdminVisitorPasses /></PlanFeatureGate>} />
                        <Route path="/admin/payment-settings"   element={<PlanFeatureGate feature="financial_controls" title="Payment Gateway" upgradeTitle="Payment Gateway" upgradeMessage="Payment gateway setup is a paid feature. Upgrade your subscription to configure online payments."><AdminPaymentSettings /></PlanFeatureGate>} />
                        <Route path="/admin/cash-payment"       element={<CashPayment />} />
                        <Route path="/admin/petty-cash"         element={<PlanFeatureGate feature="petty_cash" title="Petty Cash"><PettyCash /></PlanFeatureGate>} />
                        <Route path="/admin/announcements"      element={<Announcement />} />
                        <Route path="/admin/attendance"         element={<Attendance />} />
                        <Route path="/admin/leaves"             element={<PlanFeatureGate feature="student_app" title="Leave Management" upgradeTitle="Leave Management" upgradeMessage="Leave management is a paid feature. Upgrade your subscription to manage leave requests."><LeaveRequests /></PlanFeatureGate>} />
                        <Route path="/admin/overdue-payments"   element={<OverduePayment />} />
                        <Route path="/admin/mess-menu"          element={<PlanFeatureGate feature="student_app" title="Mess Menu" upgradeTitle="Mess Menu" upgradeMessage="Mess menu management is a paid feature. Upgrade your subscription to manage mess menus."><MessMenu /></PlanFeatureGate>} />
                        <Route path="/admin/utilities"          element={<PlanFeatureGate feature="student_app" title="Utilities" upgradeTitle="Utilities" upgradeMessage="Utilities (WiFi management) is a paid feature. Upgrade your subscription to manage utilities."><Utilities /></PlanFeatureGate>} />
                        <Route path="/admin/staff-flow"         element={<PlanFeatureGate feature="staff_management" title="Staff Management"><StaffFlow /></PlanFeatureGate>} />
                        <Route path="/admin/staff-salary"       element={<PlanFeatureGate feature="salary" title="Staff Salary"><StaffSalary /></PlanFeatureGate>} />
                        <Route path="/admin/ledger"             element={<PlanFeatureGate feature="financial_controls" title="General Ledger" upgradeTitle="General Ledger" upgradeMessage="The general ledger is a paid feature. Upgrade your subscription to view ledger transactions."><AdminLedger /></PlanFeatureGate>} />
                        <Route path="/admin/enquiries"          element={<AdminEnquiries />} />
                        <Route path="/admin/notifications"      element={<AdminNotifications />} />
                        <Route path="/admin/qr-logs"            element={<PlanFeatureGate feature="qr_checkin" title="QR Check-In"><QRLogs /></PlanFeatureGate>} />
                        <Route path="/admin/profile"            element={<AdminProfile />} />

                        {/* ---- STUDENT MODULE ---- */}
                        <Route element={<StudentLayout />}>
                          <Route path="/student"                  element={<StudentDashboard />} />
                          <Route path="/student/profile"          element={<StudentProfile />} />
                          <Route path="/student/bookings"         element={<StudentBookings />} />
                          <Route path="/student/payment"          element={<StudentPayment />} />
                          <Route path="/student/notifications"    element={<NotificationsPage />} />
                          <Route path="/student/leave"            element={<Leave />} />
                          <Route path="/student/mess-menu"        element={<StudentMessMenu />} />
                          <Route path="/student/complaints"       element={<StudentComplaints />} />
                          <Route path="/student/visitor-pass"     element={<VisitorPass />} />
                          <Route path="/student/settings"         element={<StudentSettings />} />
                        </Route>

                        {/* ---- WARDEN MODULE ---- */}
                        <Route element={<WardenLayout />}>
                          <Route path="/warden"                   element={<WardenDashboard />} />
                          <Route path="/warden/hostels"           element={<WardenHostelDetails />} />
                          <Route path="/warden/hostel/:id"        element={<WardenHostelDetails />} />
                          <Route path="/warden/pre-booking"       element={<WardenPreBooking />} />
                          <Route path="/warden/students"          element={<WardenStudents />} />
                          <Route path="/warden/overdue"           element={<WardenOverdueRecords />} />
                          <Route path="/warden/cash-collection"   element={<WardenCashCollection />} />
                          <Route path="/warden/petty-cash"        element={<WardenPettyCash />} />
                          <Route path="/warden/penalties"         element={<WardenPenalties />} />
                          <Route path="/warden/profile"           element={<WardenProfile />} />
                          <Route path="/warden/complaints"        element={<WardenComplaints />} />
                          <Route path="/warden/visitor-passes"    element={<WardenVisitorPasses />} />
                          <Route path="/warden/leaves"            element={<WardenLeaveRequests />} />
                          <Route path="/warden/attendance"        element={<WardenAttendance />} />
                          <Route path="/warden/announcements"     element={<WardenAnnouncement />} />
                          <Route path="/warden/notifications"     element={<WardenNotifications />} />
                          <Route path="/warden/enquiries"         element={<WardenEnquiries />} />
                          <Route path="/warden/qr-logs"           element={<WardenQRLogs />} />
                        </Route>

                        {/* ---- SECURITY MODULE ---- */}
                        <Route path="/security"                   element={<SecurityDashboard />} />
                        <Route path="/security/dashboard"         element={<SecurityDashboard />} />
                        <Route path="/security/visitor-passes"    element={<SecurityVisitors />} />
                        <Route path="/security/qr-logs"           element={<SecurityQRLogs />} />
                        <Route path="/security/parcels"           element={<SecurityParcels />} />
                        <Route path="/security/profile"           element={<SecurityProfile />} />

                        {/* ---- SUPER ADMIN MODULE (LOCAL ONLY) ---- */}
                        {['localhost', '127.0.0.1'].includes(window.location.hostname) && (
                            <>
                                {/* Super Admin Specific Routes */}
                                <Route path="/master-admin" element={<MasterLogin />} />
                                <Route path="/master-dashboard" element={<MasterDashboard />} />
                                <Route path="/master-admins" element={<MasterAdminList />} />
                            </>
                        )}

                        {/* ---- 404 ---- */}
                        <Route path="*" element={<NotFound />} />

                      </Routes>
                    </Suspense>
                  </main>
                </div>
              </SubscriptionProvider>
              </SecurityAuthProvider>
            </WardenAuthProvider>
          </StudentAuthProvider>
        </AdminNotificationProvider>
      </AdminAuthProvider>
    </Router>
      </SeoProvider>
    </HelmetProvider>
  );
}

export default App;