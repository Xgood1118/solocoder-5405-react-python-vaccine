import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { childApi, scheduleApi, recordApi } from '../api'

export default function ChildDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [child, setChild] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [records, setRecords] = useState([])
  const [activeTab, setActiveTab] = useState('info')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [id])

  async function loadData() {
    try {
      setLoading(true)
      const [childData, scheduleData, recordData] = await Promise.all([
        childApi.get(id),
        scheduleApi.getByChild(id),
        recordApi.list(id),
      ])
      setChild(childData)
      setSchedules(scheduleData)
      setRecords(recordData)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function generateSchedule() {
    try {
      const data = await scheduleApi.generate(id)
      setSchedules(data)
      alert('接种计划生成成功')
    } catch (error) {
      alert('生成失败: ' + error.message)
    }
  }

  if (loading) {
    return <div className="card">加载中...</div>
  }

  if (!child) {
    return <div className="card">未找到儿童档案</div>
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="btn btn-default" onClick={() => navigate('/children')}>
            ← 返回
          </button>
          <h1 className="page-title">{child.name} 的档案</h1>
          <span className={`tag ${child.gender === '男' ? 'tag-blue' : 'tag-orange'}`}>
            {child.gender}
          </span>
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <div className={`tab-item ${activeTab === 'info' ? 'active' : ''}`} onClick={() => setActiveTab('info')}>
            基本信息
          </div>
          <div className={`tab-item ${activeTab === 'schedule' ? 'active' : ''}`} onClick={() => setActiveTab('schedule')}>
            接种计划
          </div>
          <div className={`tab-item ${activeTab === 'record' ? 'active' : ''}`} onClick={() => setActiveTab('record')}>
            接种记录
          </div>
        </div>

        {activeTab === 'info' && (
          <div>
            <div className="detail-section">
              <div className="detail-section-title">基本信息</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">姓名</div>
                  <div className="detail-item-value">{child.name}</div>
                </div>
                <div>
                  <div className="detail-item-label">性别</div>
                  <div className="detail-item-value">{child.gender}</div>
                </div>
                <div>
                  <div className="detail-item-label">出生日期</div>
                  <div className="detail-item-value">{child.birth_date}</div>
                </div>
                <div>
                  <div className="detail-item-label">身份证号</div>
                  <div className="detail-item-value">{child.id_card || '未填写'}</div>
                </div>
                <div>
                  <div className="detail-item-label">家长手机号</div>
                  <div className="detail-item-value">{child.parent_phone}</div>
                </div>
                <div>
                  <div className="detail-item-label">出生医院</div>
                  <div className="detail-item-value">{child.birth_hospital || '未填写'}</div>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">健康信息</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">过敏史</div>
                  <div className="detail-item-value">
                    {child.allergies?.length > 0 ? (
                      child.allergies.map((a) => (
                        <span key={a} className="tag tag-orange" style={{ marginRight: '4px' }}>
                          {a}过敏
                        </span>
                      ))
                    ) : (
                      <span style={{ color: '#52c41a' }}>无</span>
                    )}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">接种禁忌</div>
                  <div className="detail-item-value">
                    {child.contraindications?.length > 0 ? (
                      child.contraindications.map((c) => (
                        <span key={c} className="tag tag-red" style={{ marginRight: '4px' }}>
                          {c}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: '#52c41a' }}>无</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'schedule' && (
          <div>
            <div style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#8c8c8c' }}>未来一年的接种计划</span>
              <button className="btn btn-primary" onClick={generateSchedule}>
                重新生成计划
              </button>
            </div>
            {schedules.length > 0 ? (
              <table>
                <thead>
                  <tr>
                    <th>疫苗名称</th>
                    <th>类别</th>
                    <th>剂次</th>
                    <th>计划日期</th>
                    <th>调整后日期</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {schedules.map((s) => (
                    <tr key={s.id}>
                      <td>{s.vaccine_name}</td>
                      <td>
                        <span className={`tag ${s.vaccine_category === '一类' ? 'tag-blue' : 'tag-orange'}`}>
                          {s.vaccine_category}
                        </span>
                      </td>
                      <td>第{s.dose_number}剂</td>
                      <td>{s.planned_date}</td>
                      <td style={{ color: '#1890ff' }}>{s.adjusted_date}</td>
                      <td>
                        <span className={`tag ${s.status === 'completed' ? 'tag-green' : 'tag-gray'}`}>
                          {s.status === 'completed' ? '已完成' : '待接种'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📅</div>
                <div>暂无接种计划</div>
                <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={generateSchedule}>
                  生成接种计划
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'record' && (
          <div>
            {records.length > 0 ? (
              <table>
                <thead>
                  <tr>
                    <th>疫苗名称</th>
                    <th>剂次</th>
                    <th>接种日期</th>
                    <th>批号</th>
                    <th>接种护士</th>
                    <th>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <tr key={r.id}>
                      <td>{r.vaccine_name}</td>
                      <td>第{r.dose_number}剂</td>
                      <td>{r.vaccination_date} {r.vaccination_time}</td>
                      <td>{r.batch_number}</td>
                      <td>{r.nurse_name}</td>
                      <td>
                        {r.voided ? (
                          <span className="tag tag-red">已作废</span>
                        ) : (
                          <span className="tag tag-green">有效</span>
                        )}
                        {r.aefi_reported && (
                          <span className="tag tag-orange" style={{ marginLeft: '4px' }}>
                            有不良反应
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📝</div>
                <div>暂无接种记录</div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
