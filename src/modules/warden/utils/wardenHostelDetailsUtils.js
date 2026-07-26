/**
 * Sorts floor names alphabetically and room numbers numerically
 */
export function sortHostelFloorsAndRooms(floors = []) {
    return (floors || [])
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(floor => {
            const sortedRooms = (floor.rooms || []).sort((a, b) => {
                const numA = parseInt(a.room_number.replace(/\D/g, ''), 10) || 0;
                const numB = parseInt(b.room_number.replace(/\D/g, ''), 10) || 0;
                return numA - numB;
            });
            return { ...floor, rooms: sortedRooms };
        });
}

/**
 * Calculates aggregated capacity, prebooked, occupied, and available beds across all floors
 */
export function calculateHostelStats(hostel) {
    if (!hostel || !hostel.floors) {
        return {
            totalCapacity: 0,
            totalPrebooked: 0,
            totalOccupied: 0,
            totalAvailable: 0,
        };
    }

    const totalCapacity = hostel.floors.reduce(
        (acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.capacity || 0), 0) || 0),
        0
    );
    const totalPrebooked = hostel.floors.reduce(
        (acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.pre_booked_seats || 0), 0) || 0),
        0
    );
    const totalOccupied = hostel.floors.reduce(
        (acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.active_occupied_seats || 0), 0) || 0),
        0
    );
    const totalAvailable = hostel.floors.reduce(
        (acc, f) => acc + (f.rooms?.reduce((roomAcc, r) => roomAcc + (r.available_seats || 0), 0) || 0),
        0
    );

    return {
        totalCapacity,
        totalPrebooked,
        totalOccupied,
        totalAvailable,
    };
}
