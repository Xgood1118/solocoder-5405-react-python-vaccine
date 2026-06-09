import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { childApi } from '../api'
import ChildModal from '../components/ChildModal.jsx'

export default function ChildrenList() {
  const navigate = useNavigate()
  const [children, setChildren] = useState([])
  const [keyword, setKeyword] = useState('')
  const [allergyFilter, setAllergyFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingChild, setEditingChild] = useState(null)

  useEffect(() => {
    loadChildren()
  }, [keyword, allergyFilter])

  async function loadChildren() {
    try {
      setLoading(true)
      const data = await childApi.list(keyword, allergyFilter)
      setChildren(data)
    } catch (error) {
      alert('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  function handleAdd() {
    setEditingChild(null)
    setShowModal(true)
  }

  function handleEdit(child) {
    setEditingChild(child)
    setShowModal(true)
  }

  async function handleDelete(id) {
    if (!confirm('确定要删除该儿童档案吗？')) return
    try {
      await childApi.delete(id)
      loadChildren()
    } catch (error) {
      alert('删除失败: ' + error.message)
    }
  }

  function handleView(id) {
    navigate(`/children/${id}`)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">儿童档案管理</h1>
        <button className="btn btn-primary" onClick={handleAdd}>
          + 新建档案
        </button>
      </div>

      <div className="card">
        <div className="search-bar">
          <input
            type="text"
            className="form-input"
            placeholder="搜索姓名、手机号、身份证号"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select
            className="form-select"
            style={{ width: '160px' }}
            value={allergyFilter}
            onChange={(e) => setAllergyFilter(e.target.value)}
          >
            <option value="">全部过敏史</option>
            <option value="鸡蛋">鸡蛋过敏</option>
            <option value="青霉素">青霉素过敏</option>
            <option value="牛奶">牛奶过敏</option>
          </select>
          <span style={{ color: '#8c8c8c', marginLeft: 'auto' }}>
            共 {children.length} 条记录
          </span>
        </div>

        {loading ? (
          <div className="empty-state">加载中...</div>
        ) : children.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>姓名</th>
                <th>性别</th>
                <th>出生日期</th>
                <th>家长手机号</th>
                <th>过敏史</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {children.map((child) => (
                <tr key={child.id}>
                  <td>
                    <a style={{ color: '#1890ff', cursor: 'pointer' }} onClick={() => handleView(child.id)}>
                      {child.name}
                    </a>
                  </td>
                  <td>{child.gender}</td>
                  <td>{child.birth_date}</td>
                  <td>{child.parent_phone}</td>
                  <td>
                    {child.allergies?.length > 0 ? (
                      child.allergies.map((a) => (
                        <span key={a} className="tag tag-orange" style={{ marginRight: '4px' }}>
                          {a}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: '#bfbfbf' }}>无</span>
                    )}
                  </td>
                  <td>
                    <button className="btn btn-default btn-small" onClick={() => handleEdit(child)}>
                      编辑
                    </button>
                    <button
                      className="btn btn-danger btn-small"
                      style={{ marginLeft: '8px' }}
                      onClick={() => handleDelete(child.id)}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">👶</div>
            <div>暂无儿童档案</div>
          </div>
        )}
      </div>

      {showModal && (
        <ChildModal
          child={editingChild}
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            setShowModal(false)
            loadChildren()
          }}
        />
      )}
    </div>
  )
}
