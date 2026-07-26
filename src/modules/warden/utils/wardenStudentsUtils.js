/**
 * Filters student records based on assigned hostel property and search query
 */
export function filterStudentsList(studentsData = [], selectedProperty = '', searchQuery = '') {
    const query = searchQuery.trim().toLowerCase();
    return studentsData.filter(student => {
        const matchesProperty = !selectedProperty || student.hostel_id === selectedProperty;
        const matchesSearch = !query ||
            (student.name && student.name.toLowerCase().includes(query)) ||
            (student.av_id && student.av_id.toLowerCase().includes(query)) ||
            (student.mobile && student.mobile.includes(query));
        return matchesProperty && matchesSearch;
    });
}
