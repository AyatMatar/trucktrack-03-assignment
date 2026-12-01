using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]
    public class CustomersController (ICustomerService customersService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PageResult<CustomerResponseDto>>> GetAll(
            [FromQuery] int page = 1,
            [FromQuery] int pagesize = 10,
            [FromQuery] string? searchTerm = null,
            [FromQuery] string? sortBy = null,
            [FromQuery] bool sortDescending = false)
        {
            page = Math.Max(page, 1);
            pagesize = Math.Clamp(pagesize, 1, 50);
            var customers = await customersService.GetAllCustomersAsync(page, pagesize, searchTerm, sortBy, sortDescending);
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


        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            await customersService.DeleteAsync(id);
            return NoContent();
        }

    }
}
