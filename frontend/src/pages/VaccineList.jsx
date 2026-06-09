import React, { useState, useEffect } from 'react'
import { vaccineApi } from '../api'

export default function VaccineList() {
  const [vaccines, setVaccines] = useState([])
  const [category, setCategory] = useState('')
  const [selectedVaccine, setSelectedVaccine] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadVaccines()
  }, [category])

  async function loadVaccines() {
    try {
      setLoading(true)
      const data = await vaccineApi.list(category)
      setVaccines(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">疫苗字典</h1>
      </div>

      <div className="card">
        <div className="search-bar">
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className={`btn ${!category ? 'btn-primary' : 'btn-default'}`}
              onClick={() => setCategory('')}
            >
              全部
            </button>
            <button
              className={`btn ${category === '一类' ? 'btn-primary' : 'btn-default'}`}
              onClick={() => setCategory('一类')}
            >
              一类疫苗
            </button>
            <button
              className={`btn ${category === '二类' ? 'btn-primary' : 'btn-default'}`}
              onClick={() => setCategory('二类')}
            >
              二类疫苗
            </button>
          </div>
          <span style={{ color: '#8c8c8c', marginLeft: 'auto' }}>
            共 {vaccines.length} 种疫苗
          </span>
        </div>

        {loading ? (
          <div className="empty-state">加载中...</div>
        ) : vaccines.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>疫苗名称</th>
                <th>编码</th>
                <th>类别</th>
                <th>总剂次</th>
                <th>鸡蛋过敏禁忌</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {vaccines.map((v) => (
                <tr key={v.id}>
                  <td>{v.name}</td>
                  <td style={{ fontFamily: 'monospace', color: '#8c8c8c' }}>{v.code}</td>
                  <td>
                    <span className={`tag ${v.category === '一类' ? 'tag-blue' : 'tag-orange'}`}>
                      {v.category}
                    </span>
                  </td>
                  <td>{v.total_doses} 剂</td>
                  <td>
                    {v.egg_allergy_contraindicated ? (
                      <span className="tag tag-red">是</span>
                    ) : (
                      <span className="tag tag-green">否</span>
                    )}
                  </td>
                  <td>
                    <button className="btn btn-default btn-small" onClick={() => setSelectedVaccine(v)}>
                      查看详情
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">暂无数据</div>
        )}
      </div>

      {selectedVaccine && (
        <div className="modal-overlay" onClick={() => setSelectedVaccine(null)}>
          <div className="modal" style={{ width: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{selectedVaccine.name} 详细信息</div>
              <button className="modal-close" onClick={() => setSelectedVaccine(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="detail-section">
                <div className="detail-section-title">基本信息</div>
                <div className="detail-grid">
                  <div>
                    <div className="detail-item-label">疫苗编码</div>
                    <div className="detail-item-value">{selectedVaccine.code}</div>
                  </div>
                  <div>
                    <div className="detail-item-label">疫苗类别</div>
                    <div className="detail-item-value">
                      <span className={`tag ${selectedVaccine.category === '一类' ? 'tag-blue' : 'tag-orange'}`}>
                        {selectedVaccine.category}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="detail-item-label">总剂次</div>
                    <div className="detail-item-value">{selectedVaccine.total_doses} 剂</div>
                  </div>
                </div>
                <div style={{ marginTop: '16px' }}>
                  <div className="detail-item-label">疫苗描述</div>
                  <div className="detail-item-value">{selectedVaccine.description}</div>
                </div>
              </div>

              <div className="detail-section">
                <div className="detail-section-title">接种剂次规则</div>
                <table>
                  <thead>
                    <tr>
                      <th>剂次</th>
                      <th>最小年龄（天）</th>
                      <th>最小间隔（天）</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedVaccine.dose_rules?.map((rule) => (
                      <tr key={rule.dose_number}>
                        <td>第 {rule.dose_number} 剂</td>
                        <td>{rule.min_age_days} 天</td>
                        <td>{rule.min_interval_days > 0 ? `${rule.min_interval_days} 天` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ marginTop: '8px', fontSize: '12px', color: '#8c8c8c' }}>
                  ⚠️ 月龄限制按天数计算，避免2月份跨年出错
                </div>
              </div>

              <div className="detail-section">
                <div className="detail-section-title">接种禁忌</div>
                {selectedVaccine.egg_allergy_contraindicated && (
                  <div style={{ color: '#ff4d4f', marginBottom: '8px' }}>
                    ⚠️ 鸡蛋过敏者禁用
                  </div>
                )}
                {selectedVaccine.common_contraindications?.length > 0 && (
                  <div>
                    {selectedVaccine.common_contraindications.map((c) => (
                      <span key={c} className="tag tag-red" style={{ marginRight: '6px' }}>
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-default" onClick={() => setSelectedVaccine(null)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
