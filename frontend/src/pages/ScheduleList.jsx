import React, { useState, useEffect } from 'react'
import { scheduleApi, childApi } from '../api'

export default function ScheduleList() {
  const [schedules, setSchedules] = useState([])
  const [daysAhead, setDaysAhead] = useState(7)
  const [loading, setLoading] = useState(false)
  const [children, setChildren] = useState([])
  const [selectedChild, setSelectedChild] = useState('')

  useEffect(() => {
    loadChildren()
  }, [])

  useEffect(() => {
    if (selectedChild) {
      loadChildSchedules()
    } else {
      loadUpcomingSchedules()
    }
  }, [selectedChild, daysAhead])

  async function loadChildren() {
    try {
      const data = await childApi.list()
      setChildren(data)
    } catch (error) {
      console.error('加载儿童列表失败:', error)
    }
  }

  async function loadUpcomingSchedules() {
    try {
      setLoading(true)
      const data = await scheduleApi.upcoming(daysAhead)
      setSchedules(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadChildSchedules() {
    try {
      setLoading(true)
      const data = await scheduleApi.getByChild(selectedChild)
      setSchedules(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSendReminders() {
    try {
      const result = await scheduleApi.sendReminders()
      alert(`已发送 ${result.total} 条提醒短信`)
    } catch (error) {
      alert('发送失败: ' + error.message)
    }
  }

  function getStatusTag(status) {
    switch (status) {
      case 'completed':
        return <span className="tag tag-green">已完成</span>
      case 'pending':
        return <span className="tag tag-blue">待接种</span>
      case 'expired':
        return <span className="tag tag-red">已过期</span>
      default:
        return <span className="tag tag-gray">{status}</span>
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">接种计划</h1>
        <button className="btn btn-primary" onClick={handleSendReminders}>
          发送到期提醒
        </button>
      </div>

      <div className="card">
        <div className="search-bar">
          <select
            className="form-select"
            style={{ width: '240px' }}
            value={selectedChild}
            onChange={(e) => setSelectedChild(e.target.value)}
          >
            <option value="">查看即将到期的接种（全部儿童）</option>
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} - {c.birth_date}
              </option>
            ))}
          </select>

          {!selectedChild && (
            <select
              className="form-select"
              style={{ width: '160px' }}
              value={daysAhead}
              onChange={(e) => setDaysAhead(Number(e.target.value))}
            >
              <option value={3}>未来3天</option>
              <option value={7}>未来7天</option>
              <option value={14}>未来14天</option>
              <option value={30}>未来30天</option>
            </select>
          )}

          <span style={{ color: '#8c8c8c', marginLeft: 'auto' }}>
            共 {schedules.length} 条计划
          </span>
        </div>

        <div style={{ padding: '12px', background: '#fffbe6', borderRadius: '4px', marginBottom: '16px' }}>
          💡 接种计划已自动考虑周末和节假日，接种日期会提前顺延至工作日
        </div>

        {loading ? (
          <div className="empty-state">加载中...</div>
        ) : schedules.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>儿童姓名</th>
                <th>疫苗名称</th>
                <th>类别</th>
                <th>剂次</th>
                <th>原计划日期</th>
                <th>调整后日期</th>
                <th>状态</th>
                <th>提醒已发送</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => (
                <tr key={s.id}>
                  <td>{s.child_id ? children.find(c => c.id === s.child_id)?.name || s.child_id : '-'}</td>
                  <td>{s.vaccine_name}</td>
                  <td>
                    <span className={`tag ${s.vaccine_category === '一类' ? 'tag-blue' : 'tag-orange'}`}>
                      {s.vaccine_category}
                    </span>
                  </td>
                  <td>第{s.dose_number}剂</td>
                  <td>{s.planned_date}</td>
                  <td style={{ color: '#1890ff', fontWeight: 500 }}>{s.adjusted_date}</td>
                  <td>{getStatusTag(s.status)}</td>
                  <td>
                    {s.reminder_sent ? (
                      <span className="tag tag-green">已发送</span>
                    ) : (
                      <span className="tag tag-gray">未发送</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📅</div>
            <div>暂无接种计划</div>
          </div>
        )}
      </div>
    </div>
  )
}
