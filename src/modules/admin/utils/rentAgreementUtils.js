// UUID validator helper to prevent 400 Bad Request errors on mock/non-UUID hostel IDs
export const isValidUUID = (id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// Date Calculation Helper for Rent Agreements
export const calculateAgreementEndDate = (startDateStr, validityText) => {
    if (!startDateStr) return '';
    const startDate = new Date(startDateStr);
    if (isNaN(startDate.getTime())) return '';

    let months = 11;
    if (validityText) {
        const match = validityText.match(/\d+/);
        if (match) {
            months = parseInt(match[0], 10);
            if (validityText.toLowerCase().includes('year')) {
                months = months * 12;
            }
        }
    }

    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + months);
    return endDate.toISOString().split('T')[0];
};

export const formatDateDisplay = (dateStr) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
};
