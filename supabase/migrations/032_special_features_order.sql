-- ============================================================================
-- Order the Special Features services: Popcorn, Pops & Bangs (soft),
-- Pops & Bangs (hard), DSG Fart, VMAX, then the rest in their current order.
-- Only sort_order changes. Safe to run more than once.
-- ============================================================================

WITH ranked AS (
    SELECT s.id, s.sort_order, s.name,
           CASE
               WHEN s.name ~* 'popcorn'                              THEN 1
               WHEN s.name ~* 'pop' AND s.name ~* 'soft'             THEN 2
               WHEN s.name ~* 'pop' AND s.name ~* 'hard'             THEN 3
               WHEN s.name ~* 'pop'                                  THEN 4
               WHEN s.name ~* 'fart'                                 THEN 5
               WHEN s.name ~* 'v\s*-?\s*max|speed\s*limit'           THEN 6
               ELSE 7
           END AS grp
    FROM services s
    JOIN service_categories c ON c.id = s.category_id
    WHERE c.name ILIKE 'special%'
)
UPDATE services s
SET sort_order = r.new_order
FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY grp, sort_order, name) AS new_order FROM ranked) r
WHERE s.id = r.id;

-- Check: the Special Features services in their new order.
SELECT s.sort_order, s.name, s.is_active
FROM services s
JOIN service_categories c ON c.id = s.category_id
WHERE c.name ILIKE 'special%'
ORDER BY s.sort_order;
