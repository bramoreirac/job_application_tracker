import { useEffect, useState } from "react";


function Applications({ token, message, error, isSubmitting, handleLogout, onSessionExpired }) {

	const [applications, setApplications] = useState([])
	const [isLoading, setIsLoading] = useState(true)
	const [loadError, setLoadError] = useState('')
	const [refreshCount, setRefreshCount] = useState(0)
	const [company, setCompany] = useState('')
	const [role, setRole] = useState('')
	const [isCreating, setIsCreating] = useState(false)

	function refreshApplications() {
		setIsLoading(true)
		setLoadError('')
		setRefreshCount((count) => count + 1)
	}

	async function handleCreate(event) {
		event.preventDefault()
		setIsCreating(true)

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
			if (!response.ok) throw new Error(`HTTP ${response.status}`)

			setCompany('')
			setRole('')
			refreshApplications()
		} catch (error) {
			console.error('Unable to create application:', error)
		} finally {
			setIsCreating(false)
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
					onChange={(event) => setCompany(event.target.value)}
					required
				/>

				<label htmlFor="role">Role</label>
				<input
					id="role"
					value={role}
					onChange={(event) => setRole(event.target.value)}
					required
				/>

				<button type="submit" disabled={isCreating}>
					{isCreating ? 'Adding' : 'Add application'}
				</button>
			</form>

			<h2>My applications</h2>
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
					</li>
				))}
			</ul>
		</div>
	);
}

export default Applications;
