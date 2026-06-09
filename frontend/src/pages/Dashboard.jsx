import React, { useState, useEffect } from 'react'
import { statsApi, childApi, recordApi } from '../api'

export default function Dashboard() {
  const [summary, setSummary] = useState(null)
  const [recentChildren, setRecentChildren] = useState([])
  const [upcomingSchedules, setUpcomingSchedules] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [summaryData, childrenData] = await Promise.all([
        statsApi.monthlySummary(),
        childApi.list(),
      ])
      setSummary(summaryData)
      setRecentChildren(childrenData.slice(0, 5))
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="card">加载中...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">工作台</h1>
      </div>

      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-card-title">儿童档案总数</div>
          <div className="stat-card-value">{summary?.new_children || 0}</div>
          <div className="stat-card-change">本月新增</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-title">本月接种量</div>
          <div className="stat-card-value">{summary?.total_vaccinations || 0}</div>
          <div className="stat-card-change">针次</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-title">一类苗接种</div>
          <div className="stat-card-value">{summary?.category1_vaccinations || 0}</div>
          <div className="stat-card-change">针次</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-title">不良反应</div>
          <div className="stat-card-value">{summary?.aefi_count || 0}</div>
          <div className="stat-card-change negative">例</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="card">
          <div className="detail-section-title">最近新增儿童</div>
          {recentChildren.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>性别</th>
                  <th>出生日期</th>
                  <th>家长电话</th>
                </tr>
              </thead>
              <tbody>
                {recentChildren.map((child) => (
                  <tr key={child.id}>
                    <td>{child.name}</td>
                    <td>{child.gender}</td>
                    <td>{child.birth_date}</td>
                    <td>{child.parent_phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">暂无数据</div>
          )}
        </div>

        <div className="card">
          <div className="detail-section-title">系统提示</div>
          <div style={{ padding: '16px 0' }}>
            <div style={{ padding: '12px', background: '#e6f7ff', borderRadius: '4px', marginBottom: '12px' }}>
              💡 每天凌晨自动从疾控系统同步数据
            </div>
            <div style={{ padding: '12px', background: '#f6ffed', borderRadius: '4px', marginBottom: '12px' }}>
              ✅ 接种计划已考虑周末和节假日顺延
            </div>
            <div style={{ padding: '12px', background: '#fff7e6', borderRadius: '4px' }}>
              ⏰ 到期提醒短信分上午下午两批发送
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
