import { useEffect, useState } from "react";

function JobDetailsFields({ prefix, jobUrl, setJobUrl, location, setLocation, workMode, setWorkMode, errors }) {
	const renderError = (field) => {
		const error = errors[field]
		return error && <p id={`${prefix}-${field}-error`}>{Array.isArray(error) ? error.join(' ') : error}</p>
	}

	return (
		<>
			<label htmlFor={`${prefix}-job-url`}>Job URL (optional)</label>
			<input id={`${prefix}-job-url`} type="url" maxLength={500} value={jobUrl}
				onChange={(event) => setJobUrl(event.target.value)}
				aria-invalid={Boolean(errors.job_url)} aria-describedby={errors.job_url ? `${prefix}-job_url-error` : undefined} />
			{renderError('job_url')}
			<label htmlFor={`${prefix}-location`}>Location (optional)</label>
			<input id={`${prefix}-location`} maxLength={120} value={location}
				onChange={(event) => setLocation(event.target.value)}
				aria-invalid={Boolean(errors.location)} aria-describedby={errors.location ? `${prefix}-location-error` : undefined} />
			{renderError('location')}
			<label htmlFor={`${prefix}-work-mode`}>Work mode</label>
			<select id={`${prefix}-work-mode`} value={workMode}
				onChange={(event) => setWorkMode(event.target.value)}
				aria-invalid={Boolean(errors.work_mode)} aria-describedby={errors.work_mode ? `${prefix}-work_mode-error` : undefined}>
				<option value="remote">Remote</option>
				<option value="hybrid">Hybrid</option>
				<option value="onsite">On-site</option>
			</select>
			{renderError('work_mode')}
		</>
	)
}


function Applications({ token, message, error, isSubmitting, handleLogout, onSessionExpired }) {

	const [applications, setApplications] = useState([])
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [refreshCount, setRefreshCount] = useState(0)
	const [company, setCompany] = useState('')
	const [role, setRole] = useState('')
	const [jobUrl, setJobUrl] = useState('')
	const [location, setLocation] = useState('')
	const [workMode, setWorkMode] = useState('remote')
	const [isCreating, setIsCreating] = useState(false)
	const [createError, setCreateError] = useState('')
	const [fieldErrors, setFieldErrors] = useState({})
	const [editingApplication, setEditingApplication] = useState(null)
	const [editCompany, setEditCompany] = useState('')
	const [editRole, setEditRole] = useState('')
	const [editJobUrl, setEditJobUrl] = useState('')
	const [editLocation, setEditLocation] = useState('')
	const [editWorkMode, setEditWorkMode] = useState('remote')
	const [isUpdating, setIsUpdating] = useState(false)
	const [updateError, setUpdateError] = useState('')
	const [updateFieldErrors, setUpdateFieldErrors] = useState({})
	const [deletingId, setDeletingId] = useState(null)
	const [deleteError, setDeleteError] = useState('')
	const [editNotes, setEditNotes] = useState('')
	const [editStatus, setEditStatus] = useState('saved')
	const [editAppliedOn, setEditAppliedOn] = useState('')
	const [page, setPage] = useState(1)
	const [totalCount, setTotalCount] = useState(0)
	const [hasNextPage, setHasNextPage] = useState(false)
	const [hasPreviousPage, setHasPreviousPage] = useState(false)
	const [summary, setSummary] = useState(null)
	const [summaryError, setSummaryError] = useState('')
	const [statusFilter, setStatusFilter] = useState('')
	const [searchInput, setSearchInput] = useState('')
	const [search, setSearch] = useState('')

	function refreshApplications() {
		setIsLoading(true)
		setLoadError('')
		setRefreshCount((count) => count + 1)
	}

	function changePage(nextPage) {
		setIsLoading(true)
		setLoadError('')
		setPage(nextPage)
	}

	function displayErrors(errors) {
		return Array.isArray(errors) ? errors.join(' ') : errors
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
					body: JSON.stringify({ company, role, job_url: jobUrl, location, work_mode: workMode }),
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
			setJobUrl('')
			setLocation('')
			setWorkMode('remote')
			setPage(1)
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
						job_url: editJobUrl,
						location: editLocation,
						work_mode: editWorkMode,
						notes: editNotes,
						status: editStatus,
						applied_on: editAppliedOn || null,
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
			setPage(1)
			refreshApplications()
		} catch {
			setUpdateError('Unable to update the application. Please try again.')
		} finally {
			setIsUpdating(false)
		}
	}

	async function handleDelete(application) {

		const confirmed = window.confirm(
			`Delete the application for ${application.role} at ${application.company}?`,
		)
		if (!confirmed) return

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

			if (page > 1 && applications.length === 1) {
				changePage(page - 1)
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

				const params = new URLSearchParams({ page: String(page) })

				if (statusFilter) {
					params.set('status', statusFilter)
				}
				if (search) {
					params.set('search', search)
				}
				const response = await fetch(
					`${import.meta.env.VITE_API_BASE_URL}/applications/?${params}`,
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
				setApplications(data.results)
				setTotalCount(data.count)
				setHasNextPage(data.next !== null)
				setHasPreviousPage(data.previous !== null)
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
	}, [token, onSessionExpired, refreshCount, page, statusFilter, search])

	useEffect(() => {
		const controller = new AbortController()

		async function loadSummary() {
			try {
				const response = await fetch(
					`${import.meta.env.VITE_API_BASE_URL}/applications/summary/`,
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
				setSummary(data)
				setSummaryError('')
			} catch (error) {
				if (error.name !== 'AbortError') {
					setSummaryError('Unable to load the application summary.')
				}
			}
		}

		loadSummary()
		return () => controller.abort()
	}, [token, onSessionExpired, refreshCount])

	return (
		<div className="application-page">
			<div className="dashboard-heading"><div><p className="eyebrow">YOUR OVERVIEW</p><h2>Applications</h2><p>Keep track of every opportunity, all in one place.</p></div>
			{error && <p role="alert">{error}</p>}
			<button
				className="logout-button"
				type="button"
				onClick={handleLogout}
				disabled={isSubmitting}
			>
				{isSubmitting ? 'Signing out…' : 'Sign out'}
			</button>
			</div>
			<p className="session-message" role="status">{message}</p>



			<section className="summary-section" aria-labelledby="summary-heading">
				<div className="section-heading"><div><p className="eyebrow">THE BIG PICTURE</p><h2 id="summary-heading">All your applications</h2><p>Counts across all your applications.</p></div></div>
				{summaryError && <p role="alert">{summaryError}</p>}
				{!summary && !summaryError && <p>Loading summary…</p>}
				{summary && !summaryError && (
					<ul className="summary-grid">
						{['total', 'saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn'].map((status) => (
							<li key={status}><span className="summary-label">{status}</span><strong className="summary-value">{summary[status]}</strong></li>
						))}
					</ul>
				)}
			</section>

			<section className="applications-section"><div className="section-heading"><div><p className="eyebrow">YOUR PIPELINE</p><h2>My applications</h2><p>Search and manage your opportunities.</p></div></div>

			<label htmlFor="status-filter">Filter by status</label>
			<select
				id="status-filter"
				value={statusFilter}
				onChange={(event) => {
					setIsLoading(true)
					setLoadError('')
					setPage(1)
					setStatusFilter(event.target.value)
				}
				}
			>
				<option value="">All statuses</option>
				<option value="saved">Saved</option>
				<option value="applied">Applied</option>
				<option value="interviewing">Interviewing</option>
				<option value="offer">Offer</option>
				<option value="rejected">Rejected</option>
				<option value="withdrawn">Withdrawn</option>
			</select>

			<form className="application-search"
				onSubmit={(event) => {
					event.preventDefault()
					const nextSearch = searchInput.trim()

					if (nextSearch === search && page === 1) {
						refreshApplications()
					} else {
						setIsLoading(true)
						setLoadError('')
						setPage(1)
						setSearch(nextSearch)
					}
				}}
			>
				<label htmlFor="application-search">Search company or role</label>
				<input
					id="application-search"
					value={searchInput}
					onChange={(event) => setSearchInput(event.target.value)}
				/>
				<button type="submit">Search</button>
			</form>

			<p className="result-count">{totalCount} {totalCount === 1 ? 'application' : 'applications'} found</p>
			{deleteError && <p role="alert">{deleteError}</p>}
			<button type="button" onClick={refreshApplications} disabled={isLoading}>
				Refresh list
			</button>
			{isLoading && <p>Loading Applications...</p>}
			{loadError && <p role="alert">{loadError}</p>}
			{!isLoading && !loadError && applications.length === 0 && (
				<p>
					{statusFilter || search
						? 'No applications match your filters.'
						: 'No applications yet.'}
				</p>
			)}
			<ul className="application-list">
				{applications.map((application) => (
					<li className="application-card" key={application.id}>
						<span className="application-card-title">{application.company} — {application.role}</span>
						<div className="application-card-details">
							<p>Status: {application.status}</p>
							{application.applied_on && <p>Application date: {application.applied_on}</p>}
							<p>Work mode: {application.work_mode}</p>
							{application.location && <p>Location: {application.location}</p>}
							{application.job_url && /^https?:\/\//i.test(application.job_url) && (
								<p><a href={application.job_url} target="_blank" rel="noopener noreferrer">View job posting</a></p>
							)}
							{application.notes && <p>Notes: {application.notes}</p>}
						</div>
						<button
							type="button"
							disabled={isUpdating}
							onClick={() => {
								setEditingApplication(application)
								setEditCompany(application.company)
								setEditRole(application.role)
								setEditJobUrl(application.job_url)
								setEditLocation(application.location)
								setEditWorkMode(application.work_mode)
								setUpdateError('')
								setUpdateFieldErrors({})
								setEditNotes(application.notes)
								setEditStatus(application.status)
								setEditAppliedOn(application.applied_on ?? '')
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
			<nav aria-label="Application pages">
				<button type="button" disabled={isLoading || !hasPreviousPage} onClick={() => changePage(page - 1)}>
					Previous
				</button>
				<span> Page {page} of {Math.max(1, Math.ceil(totalCount / 20))} </span>
				<button type="button" disabled={isLoading || !hasNextPage} onClick={() => changePage(page + 1)}>
					Next
				</button>
			</nav>
			</section>


			<section className="panel create-panel"><div className="section-heading"><div><p className="eyebrow">GET STARTED</p><h2>Add an application</h2><p>Save an opportunity to your tracker.</p></div></div>
			<form className="application-form" onSubmit={handleCreate}>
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

				<JobDetailsFields prefix="create" jobUrl={jobUrl} setJobUrl={setJobUrl}
					location={location} setLocation={setLocation} workMode={workMode}
					setWorkMode={setWorkMode} errors={fieldErrors} />

				{createError && <p role="alert">{createError}</p>}
				<button type="submit" disabled={isCreating}>
					{isCreating ? 'Adding' : 'Add application'}
				</button>
			</form>
			</section>

			{editingApplication && (
				<form className="application-form panel edit-panel" onSubmit={handleUpdate}>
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

					<JobDetailsFields prefix="edit" jobUrl={editJobUrl} setJobUrl={setEditJobUrl}
						location={editLocation} setLocation={setEditLocation} workMode={editWorkMode}
						setWorkMode={setEditWorkMode} errors={updateFieldErrors} />

					<label htmlFor="edit-notes">Notes</label>
					<textarea
						id="edit-notes"
						value={editNotes}
						aria-invalid={Boolean(updateFieldErrors.notes)}
						aria-describedby={updateFieldErrors.notes ? 'edit-notes-error' : undefined}
						onChange={(event) => setEditNotes(event.target.value)}
						maxLength={2000}
					/>
					{updateFieldErrors.notes && (
						<p id="edit-notes-error">{updateFieldErrors.notes.join(' ')}</p>
					)}

					<label htmlFor="edit-status">Status</label>
					<select
						id="edit-status"
						value={editStatus}
						aria-invalid={Boolean(updateFieldErrors.status)}
						aria-describedby={updateFieldErrors.status ? 'edit-status-error' : undefined}
						onChange={(event) => setEditStatus(event.target.value)}
					>
						<option value="saved">Saved</option>
						<option value="applied">Applied</option>
						<option value="interviewing">Interviewing</option>
						<option value="offer">Offer</option>
						<option value="rejected">Rejected</option>
						<option value="withdrawn">Withdrawn</option>
					</select>
					{updateFieldErrors.status && (
						<p id="edit-status-error">
							{displayErrors(updateFieldErrors.status)}
						</p>
					)}

					<label htmlFor="edit-applied-on">Application date</label>
					<input
						id="edit-applied-on"
						type="date"
						value={editAppliedOn}
						aria-invalid={Boolean(updateFieldErrors.applied_on)}
						aria-describedby={updateFieldErrors.applied_on ? 'edit-applied-on-error' : undefined}
						onChange={(event) => setEditAppliedOn(event.target.value)}
					/>
					{updateFieldErrors.applied_on && (
						<p id="edit-applied-on-error">
							{displayErrors(updateFieldErrors.applied_on)}
						</p>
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
