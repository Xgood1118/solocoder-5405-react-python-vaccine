import React, { useState, useEffect } from 'react'
import { recordApi, childApi, vaccineApi, stockApi } from '../api'

export default function RecordList() {
  const [records, setRecords] = useState([])
  const [childId, setChildId] = useState('')
  const [children, setChildren] = useState([])
  const [vaccines, setVaccines] = useState([])
  const [showVaccinateModal, setShowVaccinateModal] = useState(false)
  const [showObservationModal, setShowObservationModal] = useState(false)
  const [showAEFIModal, setShowAEFIModal] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [observationData, setObservationData] = useState(null)
  const [loading, setLoading] = useState(false)

  const [vaccinateForm, setVaccinateForm] = useState({
    child_id: '',
    vaccine_id: '',
    batch_number: '',
    dose_number: 1,
    nurse_id: 'N001',
    nurse_name: '护士小王',
    vaccination_site: '左上臂',
  })

  const [aefiForm, setAefiForm] = useState({
    symptoms: [],
    severity: '轻微',
    description: '',
    reporter: '护士小王',
  })

  const [observationTimer, setObservationTimer] = useState(null)

  useEffect(() => {
    loadData()
    return () => {
      if (observationTimer) clearInterval(observationTimer)
    }
  }, [childId])

  async function loadData() {
    try {
      setLoading(true)
      const [recordsData, childrenData, vaccinesData] = await Promise.all([
        recordApi.list(childId),
        childApi.list(),
        vaccineApi.list(),
      ])
      setRecords(recordsData)
      setChildren(childrenData)
      setVaccines(vaccinesData)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  function handleVaccinate() {
    setVaccinateForm((prev) => ({ ...prev, child_id: childId }))
    setShowVaccinateModal(true)
  }

  async function verifyBatch() {
    if (!vaccinateForm.batch_number) {
      alert('请输入批号')
      return
    }
    try {
      const batch = await stockApi.getBatchByNumber(vaccinateForm.batch_number)
      alert(`批号验证成功：${batch.vaccine_name}，剩余 ${batch.available_quantity} 支`)
      setVaccinateForm((prev) => ({ ...prev, vaccine_id: batch.vaccine_id }))
    } catch (error) {
      alert('批号验证失败: ' + error.message)
    }
  }

  async function submitVaccinate(e) {
    e.preventDefault()
    try {
      const result = await recordApi.create(vaccinateForm)
      setSelectedRecord(result)
      setShowVaccinateModal(false)
      setShowObservationModal(true)
      startObservation(result.id)
      loadData()
    } catch (error) {
      alert('接种登记失败: ' + error.message)
    }
  }

  function startObservation(recordId) {
    if (observationTimer) clearInterval(observationTimer)
    const timer = setInterval(async () => {
      try {
        const data = await recordApi.getObservation(recordId)
        setObservationData(data)
        if (data.is_completed) {
          clearInterval(timer)
        }
      } catch (error) {
        console.error('获取留观状态失败:', error)
      }
    }, 1000)
    setObservationTimer(timer)
  }

  async function handleVoid(recordId) {
    const reason = prompt('请输入作废原因：')
    if (!reason) return
    try {
      await recordApi.void(recordId, reason)
      alert('作废成功')
      loadData()
    } catch (error) {
      alert('作废失败: ' + error.message)
    }
  }

  function handleReportAEFI(record) {
    setSelectedRecord(record)
    setAefiForm({ symptoms: [], severity: '轻微', description: '', reporter: '护士小王' })
    setShowAEFIModal(true)
  }

  async function submitAEFI(e) {
    e.preventDefault()
    try {
      await recordApi.reportAEFI({
        record_id: selectedRecord.id,
        ...aefiForm,
      })
      alert('不良反应上报成功')
      setShowAEFIModal(false)
      loadData()
    } catch (error) {
      alert('上报失败: ' + error.message)
    }
  }

  const symptomOptions = ['发热', '红肿', '硬结', '皮疹', '局部疼痛', '过敏性休克', '呼吸困难', '抽搐', '呕吐', '腹泻']
  const severityOptions = ['轻微', '一般', '严重']

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">接种记录</h1>
        <button className="btn btn-primary" onClick={handleVaccinate}>
          + 接种登记
        </button>
      </div>

      <div className="card">
        <div className="search-bar">
          <select
            className="form-select"
            style={{ width: '240px' }}
            value={childId}
            onChange={(e) => setChildId(e.target.value)}
          >
            <option value="">全部儿童</option>
            {children.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} - {c.birth_date}
              </option>
            ))}
          </select>
          <span style={{ color: '#8c8c8c', marginLeft: 'auto' }}>
            共 {records.length} 条记录
          </span>
        </div>

        <div style={{ padding: '12px', background: '#e6f7ff', borderRadius: '4px', marginBottom: '16px' }}>
          📝 接种记录一旦保存不能修改，只能作废重打，确保数据不可篡改
        </div>

        {loading ? (
          <div className="empty-state">加载中...</div>
        ) : records.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>儿童姓名</th>
                <th>疫苗名称</th>
                <th>剂次</th>
                <th>接种日期</th>
                <th>批号</th>
                <th>接种护士</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td>{r.child_name}</td>
                  <td>{r.vaccine_name}</td>
                  <td>第{r.dose_number}剂</td>
                  <td>{r.vaccination_date} {r.vaccination_time}</td>
                  <td style={{ fontFamily: 'monospace' }}>{r.batch_number}</td>
                  <td>{r.nurse_name}</td>
                  <td>
                    {r.voided ? (
                      <span className="tag tag-red">已作废</span>
                    ) : (
                      <span className="tag tag-green">有效</span>
                    )}
                    {r.aefi_reported && (
                      <span className="tag tag-orange" style={{ marginLeft: '4px' }}>
                        AEFI
                      </span>
                    )}
                  </td>
                  <td>
                    {!r.voided && (
                      <>
                        <button
                          className="btn btn-default btn-small"
                          onClick={() => handleReportAEFI(r)}
                        >
                          不良反应上报
                        </button>
                        <button
                          className="btn btn-danger btn-small"
                          style={{ marginLeft: '8px' }}
                          onClick={() => handleVoid(r.id)}
                        >
                          作废
                        </button>
                      </>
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

      {showVaccinateModal && (
        <div className="modal-overlay" onClick={() => setShowVaccinateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">接种登记</div>
              <button className="modal-close" onClick={() => setShowVaccinateModal(false)}>×</button>
            </div>
            <form onSubmit={submitVaccinate}>
              <div className="modal-body">
                <div className="form-item">
                  <label className="form-label">选择儿童 *</label>
                  <select
                    className="form-select"
                    value={vaccinateForm.child_id}
                    onChange={(e) => setVaccinateForm((prev) => ({ ...prev, child_id: e.target.value }))}
                    required
                  >
                    <option value="">请选择</option>
                    {children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} - {c.birth_date}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-item">
                  <label className="form-label">疫苗批号 *</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="扫码或手动输入批号"
                      value={vaccinateForm.batch_number}
                      onChange={(e) => setVaccinateForm((prev) => ({ ...prev, batch_number: e.target.value }))}
                      required
                    />
                    <button type="button" className="btn btn-default" onClick={verifyBatch}>
                      验证批号
                    </button>
                  </div>
                  <div style={{ marginTop: '4px', fontSize: '12px', color: '#8c8c8c' }}>
                    💡 扫码验证疫苗，防止假疫苗或过期疫苗
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-item">
                    <label className="form-label">剂次 *</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={vaccinateForm.dose_number}
                      onChange={(e) => setVaccinateForm((prev) => ({ ...prev, dose_number: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  <div className="form-item">
                    <label className="form-label">接种部位</label>
                    <select
                      className="form-select"
                      value={vaccinateForm.vaccination_site}
                      onChange={(e) => setVaccinateForm((prev) => ({ ...prev, vaccination_site: e.target.value }))}
                    >
                      <option value="左上臂">左上臂</option>
                      <option value="右上臂">右上臂</option>
                      <option value="左大腿">左大腿</option>
                      <option value="右大腿">右大腿</option>
                      <option value="口服">口服</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-item">
                    <label className="form-label">护士工号</label>
                    <input
                      type="text"
                      className="form-input"
                      value={vaccinateForm.nurse_id}
                      onChange={(e) => setVaccinateForm((prev) => ({ ...prev, nurse_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-item">
                    <label className="form-label">护士姓名</label>
                    <input
                      type="text"
                      className="form-input"
                      value={vaccinateForm.nurse_name}
                      onChange={(e) => setVaccinateForm((prev) => ({ ...prev, nurse_name: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-default" onClick={() => setShowVaccinateModal(false)}>
                  取消
                </button>
                <button type="submit" className="btn btn-primary">
                  确认接种
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showObservationModal && observationData && (
        <div className="modal-overlay" onClick={() => {
          if (observationTimer) clearInterval(observationTimer)
          setShowObservationModal(false)
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">留观 30 分钟</div>
              <button className="modal-close" onClick={() => {
                if (observationTimer) clearInterval(observationTimer)
                setShowObservationModal(false)
              }}>×</button>
            </div>
            <div className="modal-body">
              <div className="observation-timer">
                <div style={{ fontSize: '16px', color: '#595959', marginBottom: '16px' }}>
                  {observationData.child_name} - {observationData.vaccine_name}
                </div>
                <div className="timer-display">
                  {Math.floor(observationData.remaining_seconds / 60).toString().padStart(2, '0')}
                  :
                  {(observationData.remaining_seconds % 60).toString().padStart(2, '0')}
                </div>
                <div className="timer-label">
                  {observationData.is_completed ? '留观结束，可以离开' : '请在留观区等待'}
                </div>
              </div>

              <div style={{ textAlign: 'center', marginTop: '20px' }}>
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    setShowObservationModal(false)
                    handleReportAEFI(selectedRecord)
                  }}
                >
                  出现不良反应，一键上报
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAEFIModal && selectedRecord && (
        <div className="modal-overlay" onClick={() => setShowAEFIModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">不良反应（AEFI）上报</div>
              <button className="modal-close" onClick={() => setShowAEFIModal(false)}>×</button>
            </div>
            <form onSubmit={submitAEFI}>
              <div className="modal-body">
                <div className="form-item">
                  <label className="form-label">接种记录</label>
                  <div className="detail-item-value">
                    {selectedRecord.child_name} - {selectedRecord.vaccine_name} 第{selectedRecord.dose_number}剂
                  </div>
                </div>

                <div className="form-item">
                  <label className="form-label">症状表现（多选）*</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    {symptomOptions.map((s) => (
                      <label key={s} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="checkbox"
                          checked={aefiForm.symptoms.includes(s)}
                          onChange={(e) => {
                            setAefiForm((prev) => ({
                              ...prev,
                              symptoms: e.target.checked
                                ? [...prev.symptoms, s]
                                : prev.symptoms.filter((x) => x !== s),
                            }))
                          }}
                        />
                        {s}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-item">
                  <label className="form-label">严重程度 *</label>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    {severityOptions.map((s) => (
                      <label key={s} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="radio"
                          name="severity"
                          value={s}
                          checked={aefiForm.severity === s}
                          onChange={(e) => setAefiForm((prev) => ({ ...prev, severity: e.target.value }))}
                        />
                        {s}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-item">
                  <label className="form-label">详细描述</label>
                  <textarea
                    className="form-textarea"
                    rows="3"
                    value={aefiForm.description}
                    onChange={(e) => setAefiForm((prev) => ({ ...prev, description: e.target.value }))}
                  />
                </div>

                <div className="form-item">
                  <label className="form-label">上报人</label>
                  <input
                    type="text"
                    className="form-input"
                    value={aefiForm.reporter}
                    onChange={(e) => setAefiForm((prev) => ({ ...prev, reporter: e.target.value }))}
                  />
                </div>

                <div style={{ padding: '12px', background: '#fff1f0', borderRadius: '4px' }}>
                  ⚠️ 严重不良反应会立刻上报疾控中心并生成转诊单
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-default" onClick={() => setShowAEFIModal(false)}>
                  取消
                </button>
                <button type="submit" className="btn btn-primary">
                  确认上报
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
