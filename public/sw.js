self.addEventListener('push', function (event) {
    if (!event.data) return;

    let data;
    try {
        data = event.data.json();
    } catch (e) {
        data = { title: 'Aavastay Notification', body: event.data.text() };
    }

    const options = {
        body: data.body || '',
        icon: '/aavastay-icon-192.png',
        badge: '/aavastay-badge-72.png',
        data: data.data ?? {},
        vibrate: [200, 100, 200],
        requireInteraction: false,
        tag: data.data?.notification_id ?? ('aavastay-' + Date.now())
    };

    event.waitUntil(
        self.registration.showNotification(data.title || 'Aavastay Notification', options)
    );
});

self.addEventListener('notificationclick', function (event) {
    event.notification.close();

    // 1. Determine target URL based on notification type
    const type = event.notification.data?.type;
    const isStaff = event.notification.data?.role === 'staff';
    const isAdmin = event.notification.data?.role === 'admin';

    let targetUrl = '/student/notifications'; // Default fallback
    if (isAdmin) targetUrl = '/admin/notifications';
    if (isStaff) targetUrl = '/warden/notifications';

    if (type) {
        if (!isStaff && !isAdmin) {
            if (type.includes('payment')) {
                targetUrl = '/student/payment';
            } else if (type.includes('leave')) {
                targetUrl = '/student/leave';
            } else if (type.includes('complaint')) {
                targetUrl = '/student/complaints';
            } else if (type.includes('penalty')) {
                targetUrl = '/student/notifications';
            } else if (type.includes('visitor')) {
                targetUrl = '/student/visitor-pass';
            } else if (type === 'room_transfer' || type === 'marked_as_left' || type === 'announcement') {
                targetUrl = '/student';
            }
        } else if (isStaff) {
            if (type.includes('complaint')) {
                targetUrl = '/warden/complaints';
            } else if (type.includes('leave')) {
                targetUrl = '/warden/leaves';
            } else if (type.includes('penalty')) {
                targetUrl = '/warden/penalties';
            } else if (type.includes('visitor')) {
                targetUrl = '/warden/visitor-passes';
            } else if (type === 'overdue_report') {
                targetUrl = '/warden/overdue';
            } else if (type === 'assignment_update') {
                targetUrl = '/warden/notifications';
            } else if (type === 'prebooking_created') {
                targetUrl = '/warden/prebookings';
            } else if (type.includes('enquir')) {
                targetUrl = '/warden/enquiries';
            } else if (type === 'student_assigned' || type === 'room_transfer') {
                targetUrl = '/warden/tenants';
            } else if (type === 'announcement') {
                targetUrl = '/warden';
            }
        } else if (isAdmin) {
            if (type.includes('complaint')) {
                targetUrl = '/admin/complaints';
            } else if (type.includes('leave')) {
                targetUrl = '/admin/leaves';
            } else if (type.includes('penalty')) {
                targetUrl = '/admin/penalties';
            } else if (type.includes('visitor')) {
                targetUrl = '/admin/visitor-passes';
            } else if (type.includes('payment') || type.includes('ledger') || type === 'advance_paid' || type === 'salary_paid') {
                targetUrl = '/admin/ledger';
            } else if (type === 'prebooking_created') {
                targetUrl = '/admin/prebooking';
            } else if (type === 'room_transfer' || type === 'student_assigned') {
                targetUrl = '/admin/room-change';
            } else if (type.includes('announcement')) {
                targetUrl = '/admin/announcements';
            } else if (type === 'enquiries_pending' || type.includes('enquir')) {
                targetUrl = '/admin/enquiries';
            } else {
                targetUrl = '/admin/notifications';
            }
        }
    }

    const urlToOpen = new URL(targetUrl, self.location.origin).href;

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
            // 2. If app is already open in a tab
            for (let client of clientList) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    client.focus();
                    // Instead of hard-navigating (which reloads the whole React app),
                    // Tell the open app tab to handle the route change via React Router
                    client.postMessage({
                        type: 'PUSH_NOTIFICATION_CLICK',
                        url: targetUrl
                    });
                    return;
                }
            }

            // 3. If no tab is open, launch a new one directly to the destination
            if (clients.openWindow) {
                return clients.openWindow(urlToOpen);
            }
        })
    );
});