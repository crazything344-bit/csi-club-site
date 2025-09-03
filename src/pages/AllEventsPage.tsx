import Events from '../components/Events';

const AllEventsPage = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <Events showAll={true} />
    </div>
  );
};

export default AllEventsPage;