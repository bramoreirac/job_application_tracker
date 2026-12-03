import { useEffect, useState } from "react";


function Applications({ token, message, error, isSubmitting, handleLogout, onSessionExpired }) {

	const [applications, setApplications] = useState([])
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [refreshCount, setRefreshCount] = useState(0)
	const [company, setCompany] = useState('')
	const [role, setRole] = useState('')
	const [isCreating, setIsCreating] = useState(false)
	const [createError, setCreateError] = useState('')
	const [fieldErrors, setFieldErrors] = useState({})
	const [editingApplication, setEditingApplication] = useState(null)
	const [editCompany, setEditCompany] = useState('')
	const [editRole, setEditRole] = useState('')
	const [isUpdating, setIsUpdating] = useState(false)
	const [updateError, setUpdateError] = useState('')
	const [updateFieldErrors, setUpdateFieldErrors] = useState({})
	const [deletingId, setDeletingId] = useState(null)
	const [deleteError, setDeleteError] = useState('')

	function refreshApplications() {
		setIsLoading(true)
		setLoadError('')
		setRefreshCount((count) => count + 1)
	}

	async function handleCreate(event) {
		event.preventDefault()
		setIsCreating(true)
		setCreateError('')
		setFieldErrors({})

		try {
			const response = await fetch(
				`${import.meta.env.VITE_API_BASE_URL}/applications/`,
				{
					method: 'POST',
					headers: {
						Authorization: `Token ${token}`,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({ company, role }),
				},
			)

			if (response.status === 401) {
				onSessionExpired()
				return
			}

			if (response.status === 400) {
				const data = await response.json()
				setFieldErrors(data)
				setCreateError('Please correct the errors below.')
				return
			}

			if (!response.ok) throw new Error(`HTTP ${response.status}`)

			setCompany('')
			setRole('')
			refreshApplications()
		} catch {
			setCreateError('Unable to create application: Please try again.')
		} finally {
			setIsCreating(false)
		}
	}

	async function handleUpdate(event) {
		event.preventDefault()
		setIsUpdating(true)
		setUpdateError('')
		setUpdateFieldErrors({})

		try {
			const response = await fetch(
				`${import.meta.env.VITE_API_BASE_URL}/applications/${editingApplication.id}/`,
				{
					method: 'PATCH',
					headers: {
						Authorization: `Token ${token}`,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						company: editCompany,
						role: editRole,
					}),
				},
			)

			if (response.status === 401) {
				onSessionExpired()
				return
			}
			if (response.status === 400) {
				const data = await response.json()
				setUpdateFieldErrors(data)
				setUpdateError('Please correct the errors below.')
				return
			}
			if (!response.ok) throw new Error(`HTTP ${response.status}`)

			setEditingApplication(null)
			refreshApplications()
		} catch {
			setUpdateError('Unable to update the application. Please try again.')
		} finally {
			setIsUpdating(false)
		}
	}

	async function handleDelete(application) {
		setDeletingId(application.id)
		setDeleteError('')

		try {
			const response = await fetch(
				`${import.meta.env.VITE_API_BASE_URL}/applications/${application.id}/`,
				{
					method: 'DELETE',
					headers: { Authorization: `Token ${token}` },
				},
			)

			if (response.status === 401) {
				onSessionExpired()
				return
			}

			if (!response.ok) throw new Error(`HTTP ${response.status}`)
			if (editingApplication?.id === application.id) {
				setEditingApplication(null)
			}

			refreshApplications()
		} catch {
			setDeleteError('Unable to delete application. Please try again.')
		} finally {
			setDeletingId(null)
		}
	}

	useEffect(() => {
		const controller = new AbortController()

		async function loadApplications() {
			try {
				const response = await fetch(
					`${import.meta.env.VITE_API_BASE_URL}/applications/`,
					{
						headers: { Authorization: `Token ${token}` },
						signal: controller.signal,
					},
				)

				if (response.status === 401) {
					onSessionExpired()
					return
				}
				if (!response.ok) throw new Error(`HTTP ${response.status}`)

				const data = await response.json()
				setApplications(data)
			} catch (error) {
				if (error.name !== 'AbortError') {
					setLoadError('Unable to load applications. Please try again.')
				}
			} finally {
				if (!controller.signal.aborted) {
					setIsLoading(false)
				}
			}
		}

		loadApplications()
		return () => controller.abort()
	}, [token, onSessionExpired, refreshCount])

	return (
		<div>
			<p role="status">{message}</p>
			{error && <p role="alert">{error}</p>}
			<button
				className="logout-button"
				type="button"
				onClick={handleLogout}
				disabled={isSubmitting}
			>
				{isSubmitting ? 'Signing out…' : 'Sign out'}
			</button>

			<h2>Add an application</h2>
			<form onSubmit={handleCreate}>
				<label htmlFor="company">Company</label>
				<input
					id="company"
					value={company}
					aria-invalid={Boolean(fieldErrors.company)}
					aria-describedby={fieldErrors.company ? 'company-error' : undefined}
					onChange={(event) => setCompany(event.target.value)}
					required
				/>
				{fieldErrors.company && (
					<p id="company-error">{fieldErrors.company.join(' ')}</p>
				)}

				<label htmlFor="role">Role</label>
				<input
					id="role"
					value={role}
					aria-invalid={Boolean(fieldErrors.role)}
					aria-describedby={fieldErrors.role ? 'role-error' : undefined}
					onChange={(event) => setRole(event.target.value)}
					required
				/>
				{fieldErrors.role && (
					<p id="role-error">{fieldErrors.role.join(' ')}</p>
				)}

				{createError && <p role="alert">{createError}</p>}
				<button type="submit" disabled={isCreating}>
					{isCreating ? 'Adding' : 'Add application'}
				</button>
			</form>

			<h2>My applications</h2>
			{deleteError && <p role="alert">{deleteError}</p>}
			<button type="button" onClick={refreshApplications} disabled={isLoading}>
				Refresh list
			</button>
			{isLoading && <p>Loading Applications...</p>}
			{loadError && <p role="alert">{loadError}</p>}
			{!isLoading && !loadError && applications.length === 0 && (
				<p>No applications yet.</p>
			)}
			<ul>
				{applications.map((application) => (
					<li key={application.id}>
						{application.company} — {application.role}
						<button
							type="button"
							disabled={isUpdating}
							onClick={() => {
								setEditingApplication(application)
								setEditCompany(application.company)
								setEditRole(application.role)
								setUpdateError('')
								setUpdateFieldErrors({})
							}}
						>
							Edit
						</button>
						<button
							type="button"
							disabled={deletingId != null}
							onClick={() => handleDelete(application)}
						>
							{deletingId === application.id ? 'Deleting' : 'Delete'}
						</button>
					</li>
				))}
			</ul>

			{editingApplication && (
				<form onSubmit={handleUpdate}>
					<h2>Edit application</h2>
					<label htmlFor="edit-company">Company</label>
					<input
						id="edit-company"
						value={editCompany}
						aria-invalid={Boolean(updateFieldErrors.company)}
						aria-describedby={updateFieldErrors.company ? 'edit-company-error' : undefined}
						onChange={(event) => setEditCompany(event.target.value)}
						required
					/>
					{updateFieldErrors.company && (
						<p id="edit-company-error">{updateFieldErrors.company.join(' ')}</p>
					)}

					<label htmlFor="edit-role">Role</label>
					<input
						id="edit-role"
						value={editRole}
						aria-invalid={Boolean(updateFieldErrors.role)}
						aria-describedby={updateFieldErrors.role ? 'edit-role-error' : undefined}
						onChange={(event) => setEditRole(event.target.value)}
						required
					/>
					{updateFieldErrors.role && (
						<p id="edit-role-error">{updateFieldErrors.role.join(' ')}</p>
					)}

					{updateError && <p role="alert">{updateError}</p>}

					<button type="submit" disabled={isUpdating}>
						{isUpdating ? 'Saving...' : 'Save Changes'}
					</button>
					<button type="button" disabled={isUpdating} onClick={() => setEditingApplication(null)}>
						Cancel
					</button>
				</form>
			)}
		</div>
	);
}

export default Applications;
