namespace TruckTrack.Core.Exceptions
{
    public class NotFoundException(string message) : Exception(message)
    {
        public NotFoundException() : this("Resource was not found.")
        {
        }
    }

    public class ConflictException(string message) : Exception(message);
    public class BusinessRuleException(string message) : Exception(message);
    public class InvalidFileException(string message) : Exception(message);
    public class UnauthorizedException(string message) : Exception(message);
    // we can add more exceptions if needed later.
}
