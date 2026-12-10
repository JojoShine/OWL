-- Fresh databases receive these widgets during seed, after initial user creation.
INSERT INTO owl_dashboard_widgets (
  id, title, widget_type, chart_type, sql_query, x_key, data_key, unit,
  sort_order, enabled, created_at, updated_at
)
SELECT id::uuid, title, 'chart', chart_type::enum_owl_dashboard_widgets_chart_type,
       sql_query, 'name', 'value', unit, sort_order, true, now(), now()
FROM (VALUES
  ('3230aaf0-1a64-4c93-996e-0c0dc81b8584', '账号状态分布', 'pie',
   $widget$
SELECT CASE status
         WHEN 'active' THEN '正常'
         WHEN 'inactive' THEN '停用'
         WHEN 'banned' THEN '封禁'
         ELSE '未知'
       END AS name,
       COUNT(*) AS value
FROM owl_users
WHERE deleted_at IS NULL
GROUP BY 1
ORDER BY value DESC, name
   $widget$, '人', 12),
  ('d7b273b4-9388-45a7-9332-3a9373ce6181', '角色用户数排行', 'bar',
   $widget$
SELECT r.name, COUNT(DISTINCT u.id) AS value
FROM owl_roles r
LEFT JOIN owl_user_roles ur ON ur.role_id = r.id AND ur.deleted_at IS NULL
LEFT JOIN owl_users u ON u.id = ur.user_id AND u.deleted_at IS NULL
WHERE r.deleted_at IS NULL
GROUP BY r.id
ORDER BY value DESC, r.name, r.id
LIMIT 8
   $widget$, '人', 13),
  ('ee88057d-4b01-4874-bd49-398ce6a6bfbe', '近30天文件上传趋势', 'line',
   $widget$
SELECT TO_CHAR(CURRENT_DATE - days_ago, 'MM-DD') AS name,
       COALESCE(uploads.value, 0) AS value
FROM generate_series(29, 0, -1) AS days(days_ago)
LEFT JOIN (
  SELECT created_at::date AS day, COUNT(*) AS value
  FROM owl_files
  WHERE deleted_at IS NULL
    AND created_at >= CURRENT_DATE - 29
    AND created_at < CURRENT_DATE + 1
  GROUP BY 1
) uploads ON uploads.day = CURRENT_DATE - days_ago
ORDER BY days_ago DESC
   $widget$, '个', 14)
) AS widgets(id, title, chart_type, sql_query, unit, sort_order)
WHERE EXISTS (SELECT 1 FROM owl_users)
ON CONFLICT (id) DO NOTHING;
