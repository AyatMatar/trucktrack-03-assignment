using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;
using static TruckTrack.Core.DTOs.CustomerDto;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]// only dispatchers and admins manage trucks
    public class CustomerController (ICustomerService customersService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<List<CustomerResponseDto>>> GetAll()
        {
            var customers = await customersService.GetAllCustomersAsync();
            return Ok(customers);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<CustomerResponseDto>> GetById(int id)
        {
            var customer = await customersService.GetByIdAsync(id);
            return Ok(customer);
        }

        [HttpPost]
        public async Task<ActionResult<CustomerResponseDto>> Create( CreateCustomerRequestDto dto)
        {
            var created = await customersService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id,  UpdateCustomerRequestDto dto)
        {
            await customersService.UpdateAsync(id, dto);
            return NoContent();
        }
        [HttpPatch("{id:int}/deactivate")]
        public async Task<IActionResult> Deactivate(int id)
        {
            await customersService.DeactivateCustomerAsync(id);
            return NoContent();
        }
    }
}
