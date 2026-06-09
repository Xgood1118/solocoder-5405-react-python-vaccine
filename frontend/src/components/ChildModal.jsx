import React, { useState, useEffect } from 'react'
import { childApi } from '../api'

export default function ChildModal({ child, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    gender: '男',
    birth_date: '',
    parent_phone: '',
    id_card: '',
    birth_hospital: '',
    allergies: [],
    contraindications: [],
  })
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (child) {
      setFormData({
        name: child.name,
        gender: child.gender,
        birth_date: child.birth_date,
        parent_phone: child.parent_phone,
        id_card: child.id_card || '',
        birth_hospital: child.birth_hospital || '',
        allergies: child.allergies || [],
        contraindications: child.contraindications || [],
      })
    }
  }, [child])

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  function handleAllergyChange(allergy, checked) {
    setFormData((prev) => ({
      ...prev,
      allergies: checked
        ? [...prev.allergies, allergy]
        : prev.allergies.filter((a) => a !== allergy),
    }))
  }

  function handleContraindicationChange(c, checked) {
    setFormData((prev) => ({
      ...prev,
      contraindications: checked
        ? [...prev.contraindications, c]
        : prev.contraindications.filter((x) => x !== c),
    }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      const data = { ...formData }
      if (!data.id_card) delete data.id_card
      if (!data.birth_hospital) delete data.birth_hospital

      if (child) {
        await childApi.update(child.id, data)
      } else {
        await childApi.create(data)
      }
      onSuccess?.()
    } catch (error) {
      alert('保存失败: ' + error.message)
    }
  }

  const allergyOptions = ['鸡蛋', '牛奶', '青霉素', '花生', '海鲜']
  const contraindicationOptions = ['发热', '哮喘', '免疫缺陷', '神经系统疾病', '急性疾病']

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{child ? '编辑儿童档案' : '新建儿童档案'}</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row">
              <div className="form-item">
                <label className="form-label">姓名 *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  required
                />
              </div>
              <div className="form-item">
                <label className="form-label">性别 *</label>
                <select
                  className="form-select"
                  value={formData.gender}
                  onChange={(e) => handleChange('gender', e.target.value)}
                >
                  <option value="男">男</option>
                  <option value="女">女</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-item">
                <label className="form-label">出生日期 *</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.birth_date}
                  onChange={(e) => handleChange('birth_date', e.target.value)}
                  required
                />
              </div>
              <div className="form-item">
                <label className="form-label">家长手机号 *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={formData.parent_phone}
                  onChange={(e) => handleChange('parent_phone', e.target.value)}
                  placeholder="11位手机号"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-item">
                <label className="form-label">身份证号</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.id_card}
                  onChange={(e) => handleChange('id_card', e.target.value)}
                  placeholder="18位身份证号"
                />
              </div>
              <div className="form-item">
                <label className="form-label">出生医院</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.birth_hospital}
                  onChange={(e) => handleChange('birth_hospital', e.target.value)}
                />
              </div>
            </div>

            <div className="form-item">
              <label className="form-label">过敏史</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {allergyOptions.map((a) => (
                  <label key={a} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="checkbox"
                      checked={formData.allergies.includes(a)}
                      onChange={(e) => handleAllergyChange(a, e.target.checked)}
                    />
                    {a}过敏
                  </label>
                ))}
              </div>
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#ff4d4f' }}>
                ⚠️ 鸡蛋过敏会影响麻腮风、乙脑、水痘、流感等疫苗接种
              </div>
            </div>

            <div className="form-item">
              <label className="form-label">接种禁忌</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {contraindicationOptions.map((c) => (
                  <label key={c} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="checkbox"
                      checked={formData.contraindications.includes(c)}
                      onChange={(e) => handleContraindicationChange(c, e.target.checked)}
                    />
                    {c}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-default" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn btn-primary">
              {child ? '保存修改' : '创建档案'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
