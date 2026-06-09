import React, { useState, useEffect } from 'react'
import { statsApi } from '../api'

export default function Statistics() {
  const [yearMonth, setYearMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [activeTab, setActiveTab] = useState('rates')
  const [ratesData, setRatesData] = useState([])
  const [unvaccinatedData, setUnvaccinatedData] = useState([])
  const [aefiData, setAefiData] = useState(null)
  const [monthlySummary, setMonthlySummary] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (activeTab === 'rates') {
      loadRates()
    } else if (activeTab === 'unvaccinated') {
      loadUnvaccinated()
    } else if (activeTab === 'aefi') {
      loadAEFI()
    } else if (activeTab === 'summary') {
      loadSummary()
    }
  }, [activeTab, yearMonth])

  async function loadRates() {
    try {
      setLoading(true)
      const data = await statsApi.vaccinationRates(yearMonth)
      setRatesData(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadUnvaccinated() {
    try {
      setLoading(true)
      const data = await statsApi.unvaccinatedList()
      setUnvaccinatedData(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadAEFI() {
    try {
      setLoading(true)
      const data = await statsApi.aefiRates(yearMonth)
      setAefiData(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadSummary() {
    try {
      setLoading(true)
      const data = await statsApi.monthlySummary(yearMonth)
      setMonthlySummary(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">统计报表</h1>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ color: '#8c8c8c' }}>月份：</span>
          <input
            type="month"
            className="form-input"
            style={{ width: '160px' }}
            value={yearMonth}
            onChange={(e) => setYearMonth(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <div className={`tab-item ${activeTab === 'summary' ? 'active' : ''}`} onClick={() => setActiveTab('summary')}>
            月度汇总
          </div>
          <div className={`tab-item ${activeTab === 'rates' ? 'active' : ''}`} onClick={() => setActiveTab('rates')}>
            接种率统计
          </div>
          <div className={`tab-item ${activeTab === 'unvaccinated' ? 'active' : ''}`} onClick={() => setActiveTab('unvaccinated')}>
            未种名单
          </div>
          <div className={`tab-item ${activeTab === 'aefi' ? 'active' : ''}`} onClick={() => setActiveTab('aefi')}>
            不良反应统计
          </div>
        </div>

        {activeTab === 'summary' && monthlySummary && (
          <div>
            <div className="stat-cards">
              <div className="stat-card">
                <div className="stat-card-title">本月新增儿童</div>
                <div className="stat-card-value">{monthlySummary.new_children}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-title">本月接种总量</div>
                <div className="stat-card-value">{monthlySummary.total_vaccinations}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-title">一类苗接种</div>
                <div className="stat-card-value">{monthlySummary.category1_vaccinations}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card-title">二类苗接种</div>
                <div className="stat-card-value">{monthlySummary.category2_vaccinations}</div>
              </div>
            </div>

            <div className="stat-cards" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
              <div className="stat-card">
                <div className="stat-card-title">不良反应例数</div>
                <div className="stat-card-value" style={{ color: '#ff4d4f' }}>
                  {monthlySummary.aefi_count}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-card-title">在库批次数</div>
                <div className="stat-card-value" style={{ color: '#1890ff' }}>
                  {monthlySummary.stock_batches_count}
                </div>
              </div>
            </div>

            <div style={{ padding: '16px', background: '#f6ffed', borderRadius: '4px', marginTop: '16px' }}>
              📊 以上数据可直接用于每月向区疾控中心对账上报
            </div>
          </div>
        )}

        {activeTab === 'rates' && (
          <div>
            {loading ? (
              <div className="empty-state">加载中...</div>
            ) : ratesData.length > 0 ? (
              <div>
                <div className="stats-chart">
                  {ratesData.slice(0, 8).map((r) => (
                    <div key={r.vaccine_id} className="stats-bar">
                      <div className="stats-bar-value">{r.vaccination_rate}%</div>
                      <div
                        className="stats-bar-fill"
                        style={{ height: `${Math.max(r.vaccination_rate, 1)}%`, maxHeight: '200px' }}
                      />
                      <div className="stats-bar-label">{r.vaccine_name.slice(0, 4)}</div>
                    </div>
                  ))}
                </div>

                <table style={{ marginTop: '20px' }}>
                  <thead>
                    <tr>
                      <th>疫苗名称</th>
                      <th>类别</th>
                      <th>应种人数</th>
                      <th>已种人数</th>
                      <th>接种率</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ratesData.map((r) => (
                      <tr key={r.vaccine_id}>
                        <td>{r.vaccine_name}</td>
                        <td>
                          <span className={`tag ${r.category === '一类' ? 'tag-blue' : 'tag-orange'}`}>
                            {r.category}
                          </span>
                        </td>
                        <td>{r.total_due}</td>
                        <td>{r.total_vaccinated}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div className="progress-bar" style={{ width: '100px' }}>
                              <div
                                className={`progress-bar-fill ${r.vaccination_rate < 80 ? (r.vaccination_rate < 50 ? 'danger' : 'warning') : ''}`}
                                style={{ width: `${r.vaccination_rate}%` }}
                              />
                            </div>
                            <span style={{ fontWeight: 500 }}>{r.vaccination_rate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">暂无数据</div>
            )}
          </div>
        )}

        {activeTab === 'unvaccinated' && (
          <div>
            {loading ? (
              <div className="empty-state">加载中...</div>
            ) : unvaccinatedData.length > 0 ? (
              <div>
                <div style={{ padding: '12px', background: '#fff7e6', borderRadius: '4px', marginBottom: '16px' }}>
                  ⚠️ 共 {unvaccinatedData.length} 人次应种未种，请及时通知家长
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>儿童姓名</th>
                      <th>性别</th>
                      <th>出生日期</th>
                      <th>家长电话</th>
                      <th>疫苗</th>
                      <th>剂次</th>
                      <th>超期天数</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unvaccinatedData.slice(0, 50).map((item, index) => (
                      <tr key={index}>
                        <td>{item.child_name}</td>
                        <td>{item.gender}</td>
                        <td>{item.birth_date}</td>
                        <td>{item.parent_phone}</td>
                        <td>{item.vaccine_name}</td>
                        <td>第{item.dose_number}剂</td>
                        <td>
                          <span className={item.days_overdue > 30 ? 'tag tag-red' : 'tag tag-orange'}>
                            超期 {item.days_overdue} 天
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {unvaccinatedData.length > 50 && (
                  <div style={{ textAlign: 'center', padding: '16px', color: '#8c8c8c' }}>
                    仅显示前 50 条，共 {unvaccinatedData.length} 条
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">🎉</div>
                <div>所有儿童都按时接种了，真棒！</div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'aefi' && aefiData && (
          <div>
            {loading ? (
              <div className="empty-state">加载中...</div>
            ) : (
              <div>
                <div className="stat-cards">
                  <div className="stat-card">
                    <div className="stat-card-title">接种总剂次</div>
                    <div className="stat-card-value">{aefiData.total_vaccinations}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-card-title">不良反应例数</div>
                    <div className="stat-card-value" style={{ color: '#ff4d4f' }}>
                      {aefiData.total_aefi}
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-card-title">总体不良反应率</div>
                    <div className="stat-card-value">{aefiData.overall_aefi_rate}%</div>
                  </div>
                </div>

                {aefiData.vaccine_stats?.length > 0 && (
                  <table style={{ marginTop: '20px' }}>
                    <thead>
                      <tr>
                        <th>疫苗名称</th>
                        <th>接种剂次</th>
                        <th>不良反应例数</th>
                        <th>不良反应率</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aefiData.vaccine_stats.map((v) => (
                        <tr key={v.vaccine_id}>
                          <td>{v.vaccine_name}</td>
                          <td>{v.vaccinations}</td>
                          <td>{v.aefi_count}</td>
                          <td>{v.aefi_rate}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <div style={{ padding: '16px', background: '#fff1f0', borderRadius: '4px', marginTop: '16px' }}>
                  ⚠️ 严重不良反应需立即上报疾控中心，并安排转诊
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
