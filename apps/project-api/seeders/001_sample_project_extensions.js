/**
 * Seeder: Sample project extensions data
 * Created: 2024-01-15
 */

const seeder = {
  name: '001_sample_project_extensions',
  description: 'Insert sample project extensions for testing',
  
  up: async (pool) => {
    const sampleData = [
      {
        shopping_list_id: 1,
        project_type: 'commercial',
        zone: 'east',
        designation_schedule: 'Q1 2024',
        delivery_date: '2024-03-15'
      },
      {
        shopping_list_id: 2,
        project_type: 'residential',
        zone: 'north',
        designation_schedule: 'Q2 2024',
        delivery_date: '2024-06-30'
      },
      {
        shopping_list_id: 3,
        project_type: 'industrial',
        zone: 'west',
        designation_schedule: 'Q3 2024',
        delivery_date: '2024-09-15'
      }
    ];

    for (const data of sampleData) {
      await pool.execute(
        `INSERT INTO project_extensions (shopping_list_id, project_type, zone, designation_schedule, delivery_date)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         project_type = VALUES(project_type),
         zone = VALUES(zone),
         designation_schedule = VALUES(designation_schedule),
         delivery_date = VALUES(delivery_date)`,
        [data.shopping_list_id, data.project_type, data.zone, data.designation_schedule, data.delivery_date]
      );
    }
    
    console.log(`✅ Seeded ${sampleData.length} project extensions`);
  },
  
  down: async (pool) => {
    await pool.execute('DELETE FROM project_extensions WHERE shopping_list_id IN (1, 2, 3)');
    console.log('✅ Removed seeded project extensions');
  }
};

module.exports = seeder;
