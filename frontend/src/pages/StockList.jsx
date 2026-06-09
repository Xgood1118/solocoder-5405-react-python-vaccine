import React, { useState, useEffect } from 'react'
import { stockApi, vaccineApi } from '../api'

export default function StockList() {
  const [batches, setBatches] = useState([])
  const [summary, setSummary] = useState([])
  const [vaccines, setVaccines] = useState([])
  const [vaccineFilter, setVaccineFilter] = useState('')
  const [showFrozen, setShowFrozen] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showLogsModal, setShowLogsModal] = useState(false)
  const [selectedBatchId, setSelectedBatchId] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('summary')

  const [addForm, setAddForm] = useState({
    vaccine_id: '',
    batch_number: '',
    quantity: '',
    manufacture_date: '',
    expiry_date: '',
    manufacturer: '',
    operator: '管理员',
  })

  useEffect(() => {
    loadData()
  }, [vaccineFilter, showFrozen, activeTab])

  async function loadData() {
    try {
      setLoading(true)
      const [batchesData, summaryData, vaccinesData] = await Promise.all([
        stockApi.listBatches(vaccineFilter, showFrozen),
        stockApi.summary(),
        vaccineApi.list(),
      ])
      setBatches(batchesData)
      setSummary(summaryData)
      setVaccines(vaccinesData)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function viewLogs(batchId) {
    try {
      const data = await stockApi.logs(batchId)
      setLogs(data)
      setSelectedBatchId(batchId)
      setShowLogsModal(true)
    } catch (error) {
      alert('加载日志失败: ' + error.message)
    }
  }

  async function handleFreeze(batch) {
    const reason = prompt('请输入冻结原因：', '手动冻结')
    if (!reason) return
    try {
      await stockApi.freeze(batch.id, reason)
      loadData()
    } catch (error) {
      alert('冻结失败: ' + error.message)
    }
  }

  async function handleUnfreeze(batch) {
    if (!confirm('确定要解冻该批次吗？')) return
    try {
      await stockApi.unfreeze(batch.id)
      loadData()
    } catch (error) {
      alert('解冻失败: ' + error.message)
    }
  }

  async function submitAdd(e) {
    e.preventDefault()
    try {
      const data = { ...addForm, quantity: Number(addForm.quantity) }
      await stockApi.createBatch(data)
      alert('入库成功')
      setShowAddModal(false)
      setAddForm({
        vaccine_id: '',
        batch_number: '',
        quantity: '',
        manufacture_date: '',
        expiry_date: '',
        manufacturer: '',
        operator: '管理员',
      })
      loadData()
    } catch (error) {
      alert('入库失败: ' + error.message)
    }
  }

  function getStockLevelPercent(available, total) {
    if (total === 0) return 0
    return Math.round((available / total) * 100)
  }

  function getStockLevelColor(percent) {
    if (percent > 50) return ''
    if (percent > 20) return 'warning'
    return 'danger'
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">疫苗库存管理</h1>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          + 疫苗入库
        </button>
      </div>

      <div className="card">
        <div className="tabs">
          <div className={`tab-item ${activeTab === 'summary' ? 'active' : ''}`} onClick={() => setActiveTab('summary')}>
            库存总览
          </div>
          <div className={`tab-item ${activeTab === 'batches' ? 'active' : ''}`} onClick={() => setActiveTab('batches')}>
            批次明细
          </div>
        </div>

        {activeTab === 'summary' && (
          <div>
            {loading ? (
              <div className="empty-state">加载中...</div>
            ) : summary.length > 0 ? (
              <table>
                <thead>
                  <tr>
                    <th>疫苗名称</th>
                    <th>批次数量</th>
                    <th>总库存</th>
                    <th>可用库存</th>
                    <th>冻结库存</th>
                    <th>库存状态</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.map((s) => {
                    const percent = getStockLevelPercent(s.available_quantity, s.total_quantity - s.frozen_quantity)
                    return (
                      <tr key={s.vaccine_id}>
                        <td>{s.vaccine_name}</td>
                        <td>{s.batch_count} 批</td>
                        <td>{s.total_quantity}</td>
                        <td style={{ color: '#52c41a', fontWeight: 500 }}>{s.available_quantity}</td>
                        <td>
                          {s.frozen_quantity > 0 && (
                            <span className="tag tag-red">{s.frozen_quantity}</span>
                          )}
                        </td>
                        <td style={{ width: '200px' }}>
                          <div className="progress-bar">
                            <div
                              className={`progress-bar-fill ${getStockLevelColor(percent)}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <div style={{ fontSize: '12px', color: '#8c8c8c', marginTop: '4px' }}>
                            {percent}%
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">暂无库存数据</div>
            )}
          </div>
        )}

        {activeTab === 'batches' && (
          <div>
            <div className="search-bar">
              <select
                className="form-select"
                style={{ width: '200px' }}
                value={vaccineFilter}
                onChange={(e) => setVaccineFilter(e.target.value)}
              >
                <option value="">全部疫苗</option>
                {vaccines.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="checkbox"
                  checked={showFrozen}
                  onChange={(e) => setShowFrozen(e.target.checked)}
                />
                显示已冻结批次
              </label>
              <span style={{ color: '#8c8c8c', marginLeft: 'auto' }}>
                共 {batches.length} 个批次
              </span>
            </div>

            <div style={{ padding: '12px', background: '#fff1f0', borderRadius: '4px', marginBottom: '16px' }}>
              🔒 过期批号自动冻结，库存扣减采用乐观锁防止超扣
            </div>

            {loading ? (
              <div className="empty-state">加载中...</div>
            ) : batches.length > 0 ? (
              <table>
                <thead>
                  <tr>
                    <th>疫苗名称</th>
                    <th>批号</th>
                    <th>生产厂家</th>
                    <th>生产日期</th>
                    <th>有效期至</th>
                    <th>库存数量</th>
                    <th>可用数量</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id} style={{ background: b.frozen ? '#fff1f0' : 'inherit' }}>
                      <td>{b.vaccine_name}</td>
                      <td style={{ fontFamily: 'monospace' }}>{b.batch_number}</td>
                      <td>{b.manufacturer || '-'}</td>
                      <td>{b.manufacture_date}</td>
                      <td>
                        <span className={b.frozen ? 'frozen-batch' : ''}>
                          {b.expiry_date}
                        </span>
                      </td>
                      <td>{b.quantity}</td>
                      <td>
                        <span style={{ color: b.available_quantity === 0 ? '#ff4d4f' : '#52c41a' }}>
                          {b.available_quantity}
                        </span>
                      </td>
                      <td>
                        {b.frozen ? (
                          <span className="tag tag-red">{b.frozen_reason}</span>
                        ) : (
                          <span className="tag tag-green">正常</span>
                        )}
                      </td>
                      <td>
                        <button className="btn btn-default btn-small" onClick={() => viewLogs(b.id)}>
                          操作日志
                        </button>
                        {b.frozen ? (
                          <button
                            className="btn btn-primary btn-small"
                            style={{ marginLeft: '8px' }}
                            onClick={() => handleUnfreeze(b)}
                          >
                            解冻
                          </button>
                        ) : (
                          <button
                            className="btn btn-danger btn-small"
                            style={{ marginLeft: '8px' }}
                            onClick={() => handleFreeze(b)}
                          >
                            冻结
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">暂无批次数据</div>
            )}
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">疫苗入库</div>
              <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
            </div>
            <form onSubmit={submitAdd}>
              <div className="modal-body">
                <div className="form-item">
                  <label className="form-label">疫苗 *</label>
                  <select
                    className="form-select"
                    value={addForm.vaccine_id}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, vaccine_id: e.target.value }))}
                    required
                  >
                    <option value="">请选择</option>
                    {vaccines.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-row">
                  <div className="form-item">
                    <label className="form-label">批号 *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="疾控系统统一格式"
                      value={addForm.batch_number}
                      onChange={(e) => setAddForm((prev) => ({ ...prev, batch_number: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-item">
                    <label className="form-label">数量（支）*</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={addForm.quantity}
                      onChange={(e) => setAddForm((prev) => ({ ...prev, quantity: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-item">
                    <label className="form-label">生产日期 *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={addForm.manufacture_date}
                      onChange={(e) => setAddForm((prev) => ({ ...prev, manufacture_date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-item">
                    <label className="form-label">有效期至 *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={addForm.expiry_date}
                      onChange={(e) => setAddForm((prev) => ({ ...prev, expiry_date: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-item">
                    <label className="form-label">生产厂家</label>
                    <input
                      type="text"
                      className="form-input"
                      value={addForm.manufacturer}
                      onChange={(e) => setAddForm((prev) => ({ ...prev, manufacturer: e.target.value }))}
                    />
                  </div>
                  <div className="form-item">
                    <label className="form-label">操作人</label>
                    <input
                      type="text"
                      className="form-input"
                      value={addForm.operator}
                      onChange={(e) => setAddForm((prev) => ({ ...prev, operator: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-default" onClick={() => setShowAddModal(false)}>
                  取消
                </button>
                <button type="submit" className="btn btn-primary">
                  确认入库
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showLogsModal && (
        <div className="modal-overlay" onClick={() => setShowLogsModal(false)}>
          <div className="modal" style={{ width: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">库存操作日志</div>
              <button className="modal-close" onClick={() => setShowLogsModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {logs.length > 0 ? (
                <table>
                  <thead>
                    <tr>
                      <th>操作类型</th>
                      <th>数量</th>
                      <th>操作人</th>
                      <th>时间</th>
                      <th>备注</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log) => (
                      <tr key={log.id}>
                        <td>
                          {log.change_type === 'stock_in' ? (
                            <span className="tag tag-green">入库</span>
                          ) : log.change_type === 'deduct' ? (
                            <span className="tag tag-orange">扣减</span>
                          ) : (
                            <span className="tag tag-gray">{log.change_type}</span>
                          )}
                        </td>
                        <td>{log.quantity}</td>
                        <td>{log.operator}</td>
                        <td>{log.operated_at}</td>
                        <td>{log.remark || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">暂无日志</div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-default" onClick={() => setShowLogsModal(false)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
