// Text-based demo curricula. Each section contains two lessons.
module.exports = [
  {
    title: 'Modern React Development: From Zero to Production',
    description: 'Master React 18, hooks, Next.js, and TypeScript with real-world projects.', category: 'Web Development', level: 'Intermediate', thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80',
    sections: [
      ['React foundations', ['Components and JSX', 'React components are functions that return UI. Use JSX to describe elements and pass data through props; keep rendering free of side effects. Exercise: build a reusable course card with a title and category.'], ['State and events', 'Use useState for values that change over time and update state from event handlers. Treat arrays and objects as immutable; practice by adding a bookmark toggle to the course card.']],
      ['Building interactive applications', ['Effects and data fetching', 'Use useEffect to synchronize with external systems, such as a network request. Handle loading, errors and cleanup; avoid effects for values that can be calculated during rendering.'], ['Routing and forms', 'Map URLs to pages with a router and use controlled form fields when the UI needs their current values. Validate form input and show useful errors before sending data to the API.']],
      ['Production workflow', ['TypeScript and testing', 'Describe props and API responses with TypeScript types and handle missing data explicitly. Test visible behavior such as submitting a form and rendering an error instead of testing internal state.'], ['Next.js and deployment', 'Next.js provides routing and server rendering options for React applications. Choose where data is fetched, configure environment variables, run a production build, and verify the deployed pages and API requests.']],
    ],
    questions: [['Which hook synchronizes a component with an external system?', ['useEffect', 'useMemo', 'useId', 'useRef'], 0], ['How should React state arrays be updated?', ['Create a new array', 'Mutate the existing array', 'Change a prop directly', 'Modify the DOM'], 0], ['What should a data-fetching UI handle?', ['Loading and errors', 'Only success', 'Only CSS', 'Only routing'], 0]],
  },
  {
    title: 'Machine Learning Fundamentals with Python', description: 'Build and deploy ML models using scikit-learn, TensorFlow, and PyTorch.', category: 'Data & AI', level: 'Beginner', thumbnail: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&q=80',
    sections: [
      ['Data foundations', ['The machine learning workflow', 'Define the prediction task and a measurable goal before choosing a model. Collect representative data, identify the target, and separate training data from evaluation data.'], ['Exploring data with pandas', 'Load a dataset into a DataFrame, inspect columns and data types, and summarize missing values. Plot distributions and investigate unusual values before making assumptions about the data.']],
      ['Training and evaluation', ['Preparing features', 'Split the data before fitting preprocessing steps to prevent leakage. Impute missing values and encode categorical variables using a pipeline fitted on the training set.'], ['Models and metrics', 'Train a baseline model with scikit-learn and compare it with a more complex model. Use metrics suited to the task, such as MAE for regression or precision and recall for classification.']],
      ['From experiment to deployment', ['Generalization and tuning', 'Use cross-validation on the training set to compare hyperparameters and monitor overfitting. Keep a final test set untouched until you select a model.'], ['Serving and monitoring', 'Save the fitted preprocessing and model together and expose predictions through a validated API. Monitor input changes, model performance, and privacy requirements after deployment.']],
    ],
    questions: [['Why split data before fitting preprocessing?', ['To reduce data leakage', 'To increase the file size', 'To remove all errors', 'To avoid evaluation'], 0], ['Which metric is commonly used for regression?', ['Mean absolute error', 'CSS specificity', 'HTTP status', 'Pixel density'], 0], ['What should be kept for final evaluation?', ['An untouched test set', 'Only training predictions', 'The source code alone', 'A random chart'], 0]],
  },
  {
    title: 'Cloud Architecture with AWS & Kubernetes', description: 'Design scalable cloud infrastructure and deploy containerized applications.', category: 'DevOps', level: 'Advanced', thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80',
    sections: [
      ['Cloud architecture', ['Designing for availability', 'Separate application components across failure domains and identify dependencies that can become single points of failure. Define recovery objectives and test backups and restoration.'], ['Networking and identity', 'Use network boundaries and least-privilege IAM policies to limit access. Keep credentials outside source code and review access to resources regularly.']],
      ['Containers and orchestration', ['Building container images', 'Package the application with pinned dependencies and a minimal runtime image. Scan images, avoid storing secrets in layers, and verify the container runs with restricted privileges.'], ['Kubernetes workloads', 'Deploy applications using Deployments and Services, and configure readiness and liveness probes. Set resource requests and limits, then observe rollout and rollback behavior.']],
      ['Operating reliably', ['Observability and scaling', 'Collect metrics, logs and traces around user-facing service objectives. Scale using measured workload signals and investigate bottlenecks before changing capacity.'], ['Delivery and recovery', 'Automate repeatable deployments and infrastructure changes with review and tests. Rehearse rollbacks and disaster recovery, and monitor both operational risk and cost.']],
    ],
    questions: [['What does Kubernetes orchestrate?', ['Containers', 'Spreadsheets', 'Email contacts', 'Source-code licenses'], 0], ['What does least privilege mean?', ['Grant only necessary access', 'Grant administrator access to everyone', 'Disable logging', 'Store secrets in images'], 0], ['What does a readiness probe indicate?', ['Whether an instance can receive traffic', 'Whether a domain is registered', 'Whether a password is strong', 'Whether source code is formatted'], 0]],
  },
  {
    title: 'UI/UX Design Principles for Digital Products', description: 'Learn user research, wireframing, prototyping, and design systems.', category: 'Design', level: 'Beginner', thumbnail: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80',
    sections: [
      ['Understanding users', ['Research goals and interviews', 'Start with a clear problem and recruit people who experience it. Ask open questions about real behavior, avoid leading prompts, and document observations.'], ['Turning research into insights', 'Group observations into patterns and distinguish evidence from assumptions. Write a concise problem statement that names the user, their need and the context.']],
      ['Designing solutions', ['User flows and wireframes', 'Map the steps needed to complete a task, including errors and alternate routes. Sketch low-fidelity screens to explore hierarchy before polishing visual details.'], ['Accessible interface design', 'Use clear labels, adequate contrast, keyboard access and visible focus states. Do not rely on color alone to communicate an action or error.']],
      ['Testing and iteration', ['Interactive prototypes', 'Connect key screens in a prototype so participants can attempt realistic tasks. Keep the prototype focused on the questions you want to answer.'], ['Usability testing and design systems', 'Observe participants completing tasks and record where they struggle without coaching them. Prioritize fixes, retest, and document reusable components and their states in a design system.']],
    ],
    questions: [['What does UX stand for?', ['User experience', 'Universal exchange', 'User execution', 'Utility extension'], 0], ['What is a wireframe used for?', ['Exploring layout and hierarchy', 'Storing passwords', 'Training a model', 'Deploying servers'], 0], ['Which helps keyboard users?', ['Visible focus states', 'Color-only feedback', 'Unlabeled icons', 'Removing focus outlines'], 0]],
  },
  {
    title: 'Full-Stack TypeScript Development', description: 'Build complete applications with TypeScript, Node.js, PostgreSQL, and React.', category: 'Web Development', level: 'Advanced', thumbnail: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=800&q=80',
    sections: [
      ['TypeScript essentials', ['Types and functions', 'TypeScript adds static types to JavaScript and checks code before it runs. Model function inputs and outputs, use unions for alternatives, and avoid unnecessary type assertions.'], ['Modeling domain data', 'Define interfaces for domain entities and use optional fields only where data may be absent. Narrow unknown input at runtime before treating it as a trusted type.']],
      ['Backend and database', ['Node.js APIs', 'Build routes around resources and validate incoming payloads at the API boundary. Return consistent errors and keep authentication and authorization separate.'], ['PostgreSQL data modeling', 'Use primary and foreign keys to model relationships and constraints to protect data integrity. Parameterize SQL queries and use migrations to track schema changes.']],
      ['Frontend and delivery', ['React integration', 'Define typed API clients and render loading, empty, success and error states. Keep server data synchronized after mutations and avoid putting secrets in frontend code.'], ['Testing and deployment', 'Test API behavior against an isolated database and exercise key user journeys. Run type checks and production builds in CI, configure environment variables, and monitor the deployed service.']],
    ],
    questions: [['What is TypeScript?', ['JavaScript with static type checking', 'A database server', 'A CSS framework', 'A browser'], 0], ['How should SQL values be supplied?', ['With parameterized queries', 'By concatenating user input', 'In a CSS file', 'As HTML comments'], 0], ['Where should external input be validated?', ['At the application boundary', 'Only in comments', 'Only after deployment', 'Never'], 0]],
  },
  {
    title: 'Deep Learning with Neural Networks', description: 'Advanced neural network architectures, CNNs, RNNs, and transformer models.', category: 'Data & AI', level: 'Advanced', thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&q=80',
    sections: [
      ['Neural network foundations', ['Layers and activations', 'A neural network composes parameterized layers and nonlinear activation functions to model relationships in data. The output layer and loss function must match the task.'], ['Training with gradient descent', 'Backpropagation computes gradients of a loss with respect to model parameters. An optimizer uses those gradients to update weights; track training and validation loss to spot overfitting.']],
      ['Architectures', ['Convolutional networks', 'Convolutional layers learn local patterns using shared filters and are widely used for image tasks. Pooling or strided operations can reduce spatial dimensions while preserving useful features.'], ['Sequences and attention', 'Recurrent networks process ordered data across time steps. Transformer models use attention to combine information across tokens; positional information helps represent order.']],
      ['Reliable experiments', ['Regularization and evaluation', 'Use appropriate train, validation and test splits and prevent overlap between related examples. Compare baselines and consider regularization, early stopping and data augmentation.'], ['Deployment and responsible use', 'Measure inference latency and resource usage before choosing a deployment target. Evaluate failure cases and bias, protect sensitive data, and monitor model behavior after release.']],
    ],
    questions: [['What does a convolutional layer learn?', ['Local patterns using shared filters', 'Database passwords', 'HTTP routes', 'CSS classes'], 0], ['What computes gradients for training?', ['Backpropagation', 'Image compression', 'DNS lookup', 'Pagination'], 0], ['What should remain separate for final evaluation?', ['Test data', 'Only training loss', 'Model source files', 'Application logs'], 0]],
  },
]

// Course-wide companion videos; individual lesson videos can override these.
const videos = [
  'https://www.youtube.com/watch?v=u6gSSpfsoOQ',
  'https://www.youtube.com/watch?v=hDKCxebp88A',
  'https://www.youtube.com/watch?v=d6WC5n9G_sM',
  'https://www.youtube.com/watch?v=mT_Jjn8RJdo',
  'https://www.youtube.com/watch?v=30LWjhZzg50',
  'https://www.youtube.com/watch?v=dPWYUELwIdM',
]
module.exports.forEach((course, index) => { course.videoUrl = videos[index] })
