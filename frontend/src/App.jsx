import { useEffect, useState } from 'react';

const emptyForm = { name: '', email: '', course: 'BCA' };

export default function App() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('Loading students...');

  async function loadStudents() {
    try {
      const response = await fetch('/api/students');
      if (!response.ok) throw new Error('Could not load students');
      setStudents(await response.json());
      setMessage('');
    } catch (error) {
      setMessage(`${error.message}. Check that the API and database are running.`);
    }
  }

  useEffect(() => { loadStudents(); }, []);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    const url = editingId ? `/api/students/${editingId}` : '/api/students';
    const method = editingId ? 'PUT' : 'POST';
    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Request failed');
      setForm(emptyForm);
      setEditingId(null);
      setMessage(editingId ? 'Student updated.' : 'Student added.');
      await loadStudents();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function edit(student) {
    setForm({ name: student.name, email: student.email, course: student.course });
    setEditingId(student.id);
  }

  async function remove(id) {
    if (!window.confirm('Delete this student?')) return;
    try {
      const response = await fetch(`/api/students/${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Delete failed');
      setMessage('Student deleted.');
      await loadStudents();
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <main className="page">
      <header>
        <p className="eyebrow">THREE-TIER DEVOPS PROJECT</p>
        <h1>Student Management</h1>
        <p className="subtitle">React · Python Flask · MySQL · Docker</p>
      </header>

      <section className="panel">
        <h2>{editingId ? 'Update student' : 'Add a student'}</h2>
        <form onSubmit={submit}>
          <label>Name<input name="name" value={form.name} onChange={updateField} required maxLength="100" /></label>
          <label>Email<input name="email" type="email" value={form.email} onChange={updateField} required maxLength="150" /></label>
          <label>Course
            <select name="course" value={form.course} onChange={updateField}>
              <option>BCA</option><option>B.Tech</option><option>MCA</option><option>BBA</option><option>Other</option>
            </select>
          </label>
          <div className="actions">
            <button type="submit">{editingId ? 'Save changes' : 'Add student'}</button>
            {editingId && <button className="secondary" type="button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="list-heading"><h2>Students</h2><span className="count">{students.length} total</span></div>
        {message && <p className="message">{message}</p>}
        {students.length === 0 ? <p className="empty">No students yet. Add the first student above.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Name</th><th>Email</th><th>Course</th><th>Actions</th></tr></thead>
            <tbody>{students.map(student => (
              <tr key={student.id}>
                <td>{student.name}</td><td>{student.email}</td><td>{student.course}</td>
                <td className="row-actions"><button className="small secondary" onClick={() => edit(student)}>Edit</button><button className="small danger" onClick={() => remove(student.id)}>Delete</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
      <footer>Demo application for learning CI/CD and cloud deployment.</footer>
    </main>
  );
}
