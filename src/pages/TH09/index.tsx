import React, { useEffect, useMemo, useState } from 'react';
import {
	PageContainer,
	ModalForm,
	ProFormDatePicker,
	ProFormSelect,
	ProFormText,
	ProFormTextArea,
} from '@ant-design/pro-components';
import { Button, Card, Col, Input, Modal, Row, Space, Statistic, Table, Tag, Typography, message } from 'antd';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';

type Priority = 'Cao' | 'Trung bình' | 'Thấp';
type Status = 'Cần làm' | 'Đang làm' | 'Hoàn thành';

type Task = {
	id: string;
	name: string;
	description: string;
	deadline: string;
	priority: Priority;
	tag: string;
	status: Status;
};

const TASK_KEY = 'TH09_TASKS';

function genId() {
	return 'id_' + Date.now().toString() + '_' + Math.floor(Math.random() * 100000).toString();
}

function loadData(): Task[] {
	const raw = localStorage.getItem(TASK_KEY);
	if (!raw) return [];
	try {
		return JSON.parse(raw) as Task[];
	} catch {
		return [];
	}
}

function saveData(tasks: Task[]) {
	localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
}

export default function TH09() {
	const [tab, setTab] = useState<'dashboard' | 'kanban' | 'list'>('dashboard');
	const [tasks, setTasks] = useState<Task[]>([]);
	const [searchText, setSearchText] = useState('');

	useEffect(() => {
		const init = loadData();
		if (init.length === 0) {
			const demo: Task[] = [
				{
					id: genId(),
					name: 'Làm bài TH09',
					description: 'Tạo dashboard + kanban + table',
					deadline: '2026-05-06',
					priority: 'Cao',
					tag: 'PTIT',
					status: 'Cần làm',
				},
				{
					id: genId(),
					name: 'Ôn React',
					description: 'Ôn hooks và state',
					deadline: '2026-05-08',
					priority: 'Trung bình',
					tag: 'React',
					status: 'Đang làm',
				},
			];
			saveData(demo);
			setTasks(demo);
		} else {
			setTasks(init);
		}
	}, []);

	function updateTasks(newTasks: Task[]) {
		saveData(newTasks);
		setTasks(newTasks);
	}

	function isOverdue(deadline: string) {
		const today = new Date().toISOString().slice(0, 10);
		return deadline < today;
	}

	const totalTask = tasks.length;
	const doneTask = tasks.filter((t) => t.status === 'Hoàn thành').length;
	const overdueTask = tasks.filter((t) => t.status !== 'Hoàn thành' && isOverdue(t.deadline)).length;

	const filteredTasks = useMemo(() => {
		if (!searchText.trim()) return tasks;
		const kw = searchText.toLowerCase();
		return tasks.filter((t) => t.name.toLowerCase().includes(kw));
	}, [tasks, searchText]);

	const columnsKanban: Status[] = ['Cần làm', 'Đang làm', 'Hoàn thành'];

	const kanbanData = useMemo(() => {
		return {
			'Cần làm': filteredTasks.filter((t) => t.status === 'Cần làm'),
			'Đang làm': filteredTasks.filter((t) => t.status === 'Đang làm'),
			'Hoàn thành': filteredTasks.filter((t) => t.status === 'Hoàn thành'),
		};
	}, [filteredTasks]);

	function onDragEnd(result: any) {
		if (!result.destination) return;

		const sourceCol = result.source.droppableId as Status;
		const destCol = result.destination.droppableId as Status;

		const sourceIndex = result.source.index;
		const destIndex = result.destination.index;

		if (sourceCol === destCol && sourceIndex === destIndex) return;

		const sourceTasks = [...kanbanData[sourceCol]];
		const destTasks = [...kanbanData[destCol]];

		const [movedTask] = sourceTasks.splice(sourceIndex, 1);

		movedTask.status = destCol;
		destTasks.splice(destIndex, 0, movedTask);

		const otherTasks = tasks.filter((t) => t.id !== movedTask.id);

		const newAll = [
			...otherTasks,
			...sourceTasks.map((x) => ({ ...x, status: sourceCol })),
			...destTasks.map((x) => ({ ...x, status: destCol })),
		];

		const finalTasks: Task[] = [];

		tasks.forEach((t) => {
			const found = newAll.find((x) => x.id === t.id);
			if (found) finalTasks.push(found);
		});

		updateTasks(finalTasks);
	}

	const tableColumns: any[] = [
		{ title: 'Tên task', dataIndex: 'name' },
		{ title: 'Mô tả', dataIndex: 'description' },
		{
			title: 'Deadline',
			dataIndex: 'deadline',
			sorter: (a: Task, b: Task) => a.deadline.localeCompare(b.deadline),
			render: (val: string) => (isOverdue(val) ? <Tag color='red'>{val}</Tag> : val),
		},
		{
			title: 'Ưu tiên',
			dataIndex: 'priority',
			filters: [
				{ text: 'Cao', value: 'Cao' },
				{ text: 'Trung bình', value: 'Trung bình' },
				{ text: 'Thấp', value: 'Thấp' },
			],
			onFilter: (value: any, record: Task) => record.priority === value,
			render: (val: Priority) => {
				if (val === 'Cao') return <Tag color='red'>Cao</Tag>;
				if (val === 'Trung bình') return <Tag color='gold'>Trung bình</Tag>;
				return <Tag color='green'>Thấp</Tag>;
			},
		},
		{ title: 'Tag', dataIndex: 'tag' },
		{
			title: 'Trạng thái',
			dataIndex: 'status',
			filters: [
				{ text: 'Cần làm', value: 'Cần làm' },
				{ text: 'Đang làm', value: 'Đang làm' },
				{ text: 'Hoàn thành', value: 'Hoàn thành' },
			],
			onFilter: (value: any, record: Task) => record.status === value,
			render: (val: Status) => {
				if (val === 'Hoàn thành') return <Tag color='green'>Hoàn thành</Tag>;
				if (val === 'Đang làm') return <Tag color='blue'>Đang làm</Tag>;
				return <Tag> Cần làm </Tag>;
			},
		},
		{
			title: 'Thao tác',
			render: (_: any, record: Task) => (
				<Space>
					<ModalForm
						title='Sửa task'
						trigger={<Button type='link'>Sửa</Button>}
						initialValues={record}
						onFinish={async (values: any) => {
							const updated = tasks.map((t) => (t.id === record.id ? { ...t, ...values } : t));
							updateTasks(updated);
							message.success('Đã cập nhật task');
							return true;
						}}
					>
						<ProFormText name='name' label='Tên task' rules={[{ required: true }]} />
						<ProFormTextArea name='description' label='Mô tả' rules={[{ required: true }]} />
						<ProFormDatePicker name='deadline' label='Deadline' rules={[{ required: true }]} />
						<ProFormSelect
							name='priority'
							label='Ưu tiên'
							options={[
								{ label: 'Cao', value: 'Cao' },
								{ label: 'Trung bình', value: 'Trung bình' },
								{ label: 'Thấp', value: 'Thấp' },
							]}
							rules={[{ required: true }]}
						/>
						<ProFormText name='tag' label='Tag' rules={[{ required: true }]} />
						<ProFormSelect
							name='status'
							label='Trạng thái'
							options={[
								{ label: 'Cần làm', value: 'Cần làm' },
								{ label: 'Đang làm', value: 'Đang làm' },
								{ label: 'Hoàn thành', value: 'Hoàn thành' },
							]}
							rules={[{ required: true }]}
						/>
					</ModalForm>

					<Button
						danger
						type='link'
						onClick={() => {
							Modal.confirm({
								title: 'Xóa task',
								content: `Xóa task "${record.name}"?`,
								onOk: () => {
									updateTasks(tasks.filter((t) => t.id !== record.id));
									message.success('Đã xóa task');
								},
							});
						}}
					>
						Xóa
					</Button>
				</Space>
			),
		},
	];

	return (
		<PageContainer title='TH09 - Theo dõi công việc cá nhân'>
			<Space style={{ marginBottom: 16 }} wrap>
				<Button type={tab === 'dashboard' ? 'primary' : 'default'} onClick={() => setTab('dashboard')}>
					Dashboard
				</Button>
				<Button type={tab === 'kanban' ? 'primary' : 'default'} onClick={() => setTab('kanban')}>
					Kanban Board
				</Button>
				<Button type={tab === 'list' ? 'primary' : 'default'} onClick={() => setTab('list')}>
					Danh sách task
				</Button>

				<ModalForm
					title='Thêm task'
					trigger={<Button type='primary'>+ Thêm task</Button>}
					onFinish={async (values: any) => {
						const newTask: Task = {
							id: genId(),
							name: values.name,
							description: values.description,
							deadline: values.deadline.format('YYYY-MM-DD'),
							priority: values.priority,
							tag: values.tag,
							status: values.status,
						};

						updateTasks([newTask, ...tasks]);
						message.success('Thêm task thành công');
						return true;
					}}
				>
					<ProFormText name='name' label='Tên task' rules={[{ required: true }]} />
					<ProFormTextArea name='description' label='Mô tả' rules={[{ required: true }]} />
					<ProFormDatePicker name='deadline' label='Deadline' rules={[{ required: true }]} />
					<ProFormSelect
						name='priority'
						label='Ưu tiên'
						options={[
							{ label: 'Cao', value: 'Cao' },
							{ label: 'Trung bình', value: 'Trung bình' },
							{ label: 'Thấp', value: 'Thấp' },
						]}
						rules={[{ required: true }]}
					/>
					<ProFormText name='tag' label='Tag' rules={[{ required: true }]} />
					<ProFormSelect
						name='status'
						label='Trạng thái'
						options={[
							{ label: 'Cần làm', value: 'Cần làm' },
							{ label: 'Đang làm', value: 'Đang làm' },
							{ label: 'Hoàn thành', value: 'Hoàn thành' },
						]}
						rules={[{ required: true }]}
					/>
				</ModalForm>
			</Space>

			<Input
				style={{ marginBottom: 16 }}
				placeholder='Tìm kiếm task theo tên...'
				value={searchText}
				onChange={(e) => setSearchText(e.target.value)}
			/>

			{tab === 'dashboard' && (
				<Row gutter={[16, 16]}>
					<Col xs={24} md={8}>
						<Card>
							<Statistic title='Tổng số task' value={totalTask} />
						</Card>
					</Col>
					<Col xs={24} md={8}>
						<Card>
							<Statistic title='Task hoàn thành' value={doneTask} />
						</Card>
					</Col>
					<Col xs={24} md={8}>
						<Card>
							<Statistic title='Task quá hạn' value={overdueTask} />
						</Card>
					</Col>
				</Row>
			)}

			{tab === 'kanban' && (
				<DragDropContext onDragEnd={onDragEnd}>
					<Row gutter={[16, 16]}>
						{columnsKanban.map((col) => (
							<Col xs={24} md={8} key={col}>
								<Card title={col}>
									<Droppable droppableId={col}>
										{(provided) => (
											<div ref={provided.innerRef} {...provided.droppableProps} style={{ minHeight: 400 }}>
												{kanbanData[col].map((task, index) => (
													<Draggable key={task.id} draggableId={task.id} index={index}>
														{(provided2) => (
															<div
																ref={provided2.innerRef}
																{...provided2.draggableProps}
																{...provided2.dragHandleProps}
																style={{
																	padding: 12,
																	border: '1px solid #ddd',
																	borderRadius: 8,
																	marginBottom: 10,
																	background: '#fff',
																	...provided2.draggableProps.style,
																}}
															>
																<Typography.Text strong>{task.name}</Typography.Text>
																<div>{task.description}</div>
																<div style={{ marginTop: 6 }}>
																	<Tag color='blue'>{task.deadline}</Tag>
																	<Tag>{task.priority}</Tag>
																	<Tag color='purple'>{task.tag}</Tag>
																</div>
															</div>
														)}
													</Draggable>
												))}
												{provided.placeholder}
											</div>
										)}
									</Droppable>
								</Card>
							</Col>
						))}
					</Row>
				</DragDropContext>
			)}

			{tab === 'list' && (
				<Table rowKey='id' columns={tableColumns} dataSource={filteredTasks} pagination={{ pageSize: 5 }} />
			)}
		</PageContainer>
	);
}
